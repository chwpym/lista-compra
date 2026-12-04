import { isValidCnpj, normalizeOptionalString, onlyDigits } from '../lib/documento';
import { AppError } from '../lib/errors';

export interface ConsultaCnpjDto {
  cnpj: string;
  razaoSocial: string;
  nomeFantasia: string | null;
  telefone: string | null;
  email: string | null;
  cep: string | null;
  logradouro: string | null;
  numero: string | null;
  complemento: string | null;
  bairro: string | null;
  cidade: string | null;
  uf: string | null;
}

export interface ConsultaCepDto {
  cep: string;
  logradouro: string | null;
  complemento: string | null;
  bairro: string | null;
  cidade: string | null;
  uf: string | null;
}

interface HttpJsonResult {
  status: number;
  data: unknown;
}

class ExternalLookupError extends Error {
  constructor(
    public readonly kind: 'NOT_FOUND' | 'RATE_LIMIT' | 'TIMEOUT' | 'UPSTREAM',
    message: string,
  ) {
    super(message);
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readString(obj: Record<string, unknown>, key: string): string | null {
  const val = obj[key];
  return typeof val === 'string' ? normalizeOptionalString(val) : null;
}

function normalizeUf(value: string | null): string | null {
  if (!value) return null;
  const clean = value.trim().toUpperCase().slice(0, 2);
  return clean.length === 2 ? clean : null;
}

function normalizeCepDigits(value: string | null): string | null {
  if (!value) return null;
  const digits = onlyDigits(value);
  return digits.length === 8 ? digits : null;
}

function normalizePhone(value: string | null): string | null {
  if (!value) return null;
  const digits = onlyDigits(value);
  return digits.length >= 8 ? digits.slice(0, 11) : normalizeOptionalString(value);
}

async function fetchJsonWithTimeout(url: string, timeoutMs: number): Promise<HttpJsonResult> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    const text = await response.text();
    let data: unknown = null;
    if (text.trim().length > 0) {
      try {
        data = JSON.parse(text) as unknown;
      } catch {
        data = null;
      }
    }
    return { status: response.status, data };
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw new ExternalLookupError(
        'TIMEOUT',
        'Tempo limite esgotado ao consultar serviço externo.',
      );
    }
    throw new ExternalLookupError(
      'UPSTREAM',
      'Não foi possível conectar ao serviço externo de consulta.',
    );
  } finally {
    clearTimeout(timer);
  }
}

function mapExternalErrorToAppError(
  error: ExternalLookupError,
  entityLabel: 'CNPJ' | 'CEP',
): AppError {
  switch (error.kind) {
    case 'NOT_FOUND':
      return new AppError(
        404,
        `${entityLabel} não encontrado nas bases consultadas.`,
        `${entityLabel}_NAO_ENCONTRADO`,
      );
    case 'RATE_LIMIT':
      return new AppError(
        429,
        `Muitas consultas de ${entityLabel} em sequência. Aguarde alguns segundos e tente novamente.`,
        'CONSULTA_LIMITE_EXCEDIDO',
      );
    case 'TIMEOUT':
      return new AppError(
        504,
        `O serviço de consulta de ${entityLabel} demorou para responder. Tente novamente.`,
        'CONSULTA_TIMEOUT',
      );
    case 'UPSTREAM':
      return new AppError(
        502,
        `Serviço de consulta de ${entityLabel} temporariamente indisponível.`,
        'CONSULTA_INDISPONIVEL',
      );
  }
}

function throwForHttpStatus(status: number, entityLabel: 'CNPJ' | 'CEP'): never {
  if (status === 404) {
    throw new ExternalLookupError('NOT_FOUND', `${entityLabel} não encontrado.`);
  }
  if (status === 429) {
    throw new ExternalLookupError('RATE_LIMIT', 'Limite de requisições atingido.');
  }
  throw new ExternalLookupError('UPSTREAM', `Falha HTTP ${status} no provedor externo.`);
}

function parseBrasilApiCnpj(digits: string, data: unknown): ConsultaCnpjDto | null {
  if (!isRecord(data)) return null;
  const razaoSocial = readString(data, 'razao_social');
  if (!razaoSocial) return null;

  const telefone =
    normalizePhone(readString(data, 'ddd_telefone_1')) ??
    normalizePhone(readString(data, 'ddd_telefone_2'));
  const tipoLogradouro = readString(data, 'descricao_tipo_de_logradouro');
  const rawLogradouro = readString(data, 'logradouro');
  const logradouro =
    tipoLogradouro && rawLogradouro && !rawLogradouro.toUpperCase().startsWith(tipoLogradouro.toUpperCase())
      ? `${tipoLogradouro} ${rawLogradouro}`
      : rawLogradouro;

  return {
    cnpj: digits,
    razaoSocial,
    nomeFantasia: readString(data, 'nome_fantasia'),
    telefone,
    email: readString(data, 'email'),
    cep: normalizeCepDigits(readString(data, 'cep')),
    logradouro,
    numero: readString(data, 'numero'),
    complemento: readString(data, 'complemento'),
    bairro: readString(data, 'bairro'),
    cidade: readString(data, 'municipio'),
    uf: normalizeUf(readString(data, 'uf')),
  };
}

function parseReceitaWsCnpj(digits: string, data: unknown): ConsultaCnpjDto | null {
  if (!isRecord(data)) return null;
  if (readString(data, 'status')?.toUpperCase() === 'ERROR') {
    const msg = (readString(data, 'message') ?? '').toLowerCase();
    if (msg.includes('não encontrado') || msg.includes('invalido') || msg.includes('inválido')) {
      throw new ExternalLookupError('NOT_FOUND', 'CNPJ não encontrado.');
    }
    throw new ExternalLookupError('UPSTREAM', 'ReceitaWS retornou erro na consulta.');
  }

  const razaoSocial = readString(data, 'nome');
  if (!razaoSocial) return null;

  return {
    cnpj: digits,
    razaoSocial,
    nomeFantasia: readString(data, 'fantasia'),
    telefone: normalizePhone(readString(data, 'telefone')),
    email: readString(data, 'email'),
    cep: normalizeCepDigits(readString(data, 'cep')),
    logradouro: readString(data, 'logradouro'),
    numero: readString(data, 'numero'),
    complemento: readString(data, 'complemento'),
    bairro: readString(data, 'bairro'),
    cidade: readString(data, 'municipio'),
    uf: normalizeUf(readString(data, 'uf')),
  };
}

async function runWithFallback<T>(
  providers: Array<() => Promise<T>>,
  entityLabel: 'CNPJ' | 'CEP',
): Promise<T> {
  let lastError: ExternalLookupError | null = null;
  for (const provider of providers) {
    try {
      return await provider();
    } catch (error) {
      if (error instanceof ExternalLookupError) {
        lastError = error;
        continue;
      }
      lastError = new ExternalLookupError('UPSTREAM', 'Falha inesperada na consulta externa.');
    }
  }
  throw mapExternalErrorToAppError(
    lastError ?? new ExternalLookupError('UPSTREAM', 'Falha na consulta externa.'),
    entityLabel,
  );
}

/** Consulta dados públicos de CNPJ via BrasilAPI com fallback para ReceitaWS. */
export async function consultarCnpj(rawCnpj: string): Promise<ConsultaCnpjDto> {
  const digits = onlyDigits(rawCnpj);
  if (!isValidCnpj(digits)) {
    throw new AppError(400, 'CNPJ inválido. Informe 14 dígitos válidos.', 'CNPJ_INVALIDO');
  }

  return runWithFallback<ConsultaCnpjDto>(
    [
      async () => {
        const res = await fetchJsonWithTimeout(
          `https://brasilapi.com.br/api/cnpj/v1/${digits}`,
          6000,
        );
        if (res.status !== 200) throwForHttpStatus(res.status, 'CNPJ');
        const parsed = parseBrasilApiCnpj(digits, res.data);
        if (!parsed) throw new ExternalLookupError('UPSTREAM', 'Resposta inválida da BrasilAPI.');
        return parsed;
      },
      async () => {
        const res = await fetchJsonWithTimeout(
          `https://receitaws.com.br/v1/cnpj/${digits}`,
          6000,
        );
        if (res.status !== 200) throwForHttpStatus(res.status, 'CNPJ');
        const parsed = parseReceitaWsCnpj(digits, res.data);
        if (!parsed) throw new ExternalLookupError('UPSTREAM', 'Resposta inválida da ReceitaWS.');
        return parsed;
      },
    ],
    'CNPJ',
  );
}

function parseViaCep(digits: string, data: unknown): ConsultaCepDto | null {
  if (!isRecord(data)) return null;
  if (data.erro === true || data.erro === 'true') {
    throw new ExternalLookupError('NOT_FOUND', 'CEP não encontrado.');
  }
  return {
    cep: digits,
    logradouro: readString(data, 'logradouro'),
    complemento: readString(data, 'complemento'),
    bairro: readString(data, 'bairro'),
    cidade: readString(data, 'localidade'),
    uf: normalizeUf(readString(data, 'uf')),
  };
}

function parseBrasilApiCep(digits: string, data: unknown): ConsultaCepDto | null {
  if (!isRecord(data)) return null;
  const cidade = readString(data, 'city');
  const uf = normalizeUf(readString(data, 'state'));
  if (!cidade && !uf) return null;
  return {
    cep: digits,
    logradouro: readString(data, 'street'),
    complemento: null,
    bairro: readString(data, 'neighborhood'),
    cidade,
    uf,
  };
}

/** Consulta endereço por CEP via ViaCEP com fallback para BrasilAPI CEP v2. */
export async function consultarCep(rawCep: string): Promise<ConsultaCepDto> {
  const digits = onlyDigits(rawCep);
  if (digits.length !== 8) {
    throw new AppError(400, 'CEP inválido. Informe 8 dígitos numéricos.', 'CEP_INVALIDO');
  }

  return runWithFallback<ConsultaCepDto>(
    [
      async () => {
        const res = await fetchJsonWithTimeout(`https://viacep.com.br/ws/${digits}/json/`, 5000);
        if (res.status !== 200) throwForHttpStatus(res.status, 'CEP');
        const parsed = parseViaCep(digits, res.data);
        if (!parsed) throw new ExternalLookupError('UPSTREAM', 'Resposta inválida do ViaCEP.');
        return parsed;
      },
      async () => {
        const res = await fetchJsonWithTimeout(
          `https://brasilapi.com.br/api/cep/v2/${digits}`,
          5000,
        );
        if (res.status !== 200) throwForHttpStatus(res.status, 'CEP');
        const parsed = parseBrasilApiCep(digits, res.data);
        if (!parsed) throw new ExternalLookupError('UPSTREAM', 'Resposta inválida da BrasilAPI CEP.');
        return parsed;
      },
    ],
    'CEP',
  );
}
