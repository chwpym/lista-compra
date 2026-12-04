import { PapelPessoa, TipoPessoa } from '@prisma/client';
import {
  isValidCnpj,
  isValidCpf,
  normalizeOptionalString,
  onlyDigits,
} from '../lib/documento';
import { AppError } from '../lib/errors';

export interface ParsedPessoaCsvRow {
  linha: number;
  codigoErp: string | null;
  tipo: TipoPessoa;
  papel: PapelPessoa;
  documento: string;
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

export interface ImportacaoPessoaCsvErro {
  linha: number;
  motivo: string;
}

export interface ParsePessoasCsvResult {
  totalLinhas: number;
  validos: ParsedPessoaCsvRow[];
  ignorados: number;
  erros: ImportacaoPessoaCsvErro[];
}

export const MODELO_PESSOAS_CSV = [
  'codigo_erp;tipo;papel;documento;razao_social;nome_fantasia;telefone;email;cep;logradouro;numero;complemento;bairro;cidade;uf',
  '1001;PJ;FORNECEDOR;11222333000181;DISTRIBUIDORA EXEMPLO AUTO PECAS LTDA;DISTRIBUIDORA EXEMPLO;11999998888;compras@exemplo.com.br;01001000;Praca da Se;100;Sala 2;Se;Sao Paulo;SP',
].join('\r\n');

const utf8FatalDecoder = new TextDecoder('utf-8', { fatal: true });
const win1252Decoder = new TextDecoder('windows-1252');

/** Decodifica buffer CSV aceitando UTF-8 (com ou sem BOM) e fallback Windows-1252. */
export function decodeCsvBuffer(buffer: Buffer | Uint8Array): string {
  let decoded: string;
  try {
    decoded = utf8FatalDecoder.decode(buffer);
  } catch {
    decoded = win1252Decoder.decode(buffer);
  }
  return decoded.replace(/^\uFEFF/, '');
}

function normalizeHeaderName(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\s-]+/g, '_');
}

function detectDelimiter(headerLine: string): ';' | ',' {
  let semicolons = 0;
  let commas = 0;
  let inQuotes = false;
  for (let i = 0; i < headerLine.length; i += 1) {
    const ch = headerLine[i];
    if (ch === '"') inQuotes = !inQuotes;
    else if (!inQuotes && ch === ';') semicolons += 1;
    else if (!inQuotes && ch === ',') commas += 1;
  }
  return semicolons >= commas ? ';' : ',';
}

function parseCsvLine(line: string, delimiter: ';' | ','): string[] {
  const fields: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      fields.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  fields.push(current.trim());
  return fields;
}

function resolveTipoPessoa(rawTipo: string | null, digits: string): TipoPessoa | null {
  if (rawTipo) {
    const upper = rawTipo.toUpperCase();
    if (upper === 'PJ' || upper === 'J' || upper === 'JURIDICA') return TipoPessoa.PJ;
    if (upper === 'PF' || upper === 'F' || upper === 'FISICA') return TipoPessoa.PF;
    return null;
  }
  if (digits.length === 14) return TipoPessoa.PJ;
  if (digits.length === 11) return TipoPessoa.PF;
  return null;
}

function resolvePapelPessoa(rawPapel: string | null): PapelPessoa | null {
  if (!rawPapel) return PapelPessoa.FORNECEDOR;
  const upper = rawPapel.toUpperCase();
  if (upper === 'FORNECEDOR' || upper === 'CLIENTE' || upper === 'AMBOS') {
    return upper as PapelPessoa;
  }
  return null;
}

/** Faz parse e validação determinística do CSV de fornecedores/pessoas. */
export function parsePessoasCsvContent(input: Buffer | Uint8Array | string): ParsePessoasCsvResult {
  const text = typeof input === 'string' ? input.replace(/^\uFEFF/, '') : decodeCsvBuffer(input);
  const rawLines = text.split(/\r?\n/);

  const nonEmptyLines: Array<{ linha: number; content: string }> = [];
  rawLines.forEach((content, index) => {
    if (content.trim().length > 0) nonEmptyLines.push({ linha: index + 1, content });
  });

  if (nonEmptyLines.length === 0) {
    throw new AppError(400, 'O arquivo CSV não possui cabeçalho ou linhas de dados.', 'CSV_VAZIO');
  }

  const headerEntry = nonEmptyLines[0];
  const delimiter = detectDelimiter(headerEntry.content);
  const headers = parseCsvLine(headerEntry.content, delimiter).map(normalizeHeaderName);
  const colIndex = new Map<string, number>();
  headers.forEach((h, idx) => {
    if (h && !colIndex.has(h)) colIndex.set(h, idx);
  });

  if (!colIndex.has('documento') || !colIndex.has('razao_social')) {
    throw new AppError(
      400,
      'Cabeçalho CSV inválido: as colunas obrigatórias "documento" e "razao_social" não foram encontradas.',
      'CSV_CABECALHO_INVALIDO',
    );
  }

  const getCol = (cols: string[], name: string): string | null => {
    const idx = colIndex.get(name);
    return idx === undefined ? null : normalizeOptionalString(cols[idx]);
  };

  const dataLines = nonEmptyLines.slice(1);
  const deduped = new Map<string, ParsedPessoaCsvRow>();
  const erros: ImportacaoPessoaCsvErro[] = [];
  let ignorados = 0;

  for (const { linha, content } of dataLines) {
    const cols = parseCsvLine(content, delimiter);
    const rawDoc = getCol(cols, 'documento');
    const digits = rawDoc ? onlyDigits(rawDoc) : '';
    const tipo = resolveTipoPessoa(getCol(cols, 'tipo'), digits);
    const papel = resolvePapelPessoa(getCol(cols, 'papel'));
    const razaoSocial = getCol(cols, 'razao_social');

    if (!tipo || (tipo === TipoPessoa.PJ ? !isValidCnpj(digits) : !isValidCpf(digits))) {
      ignorados += 1;
      erros.push({ linha, motivo: 'CPF/CNPJ ausente ou inválido.' });
      continue;
    }
    if (!papel) {
      ignorados += 1;
      erros.push({ linha, motivo: 'Papel inválido (use FORNECEDOR, CLIENTE ou AMBOS).' });
      continue;
    }
    if (!razaoSocial || razaoSocial.length < 2) {
      ignorados += 1;
      erros.push({ linha, motivo: 'Razão social / nome deve ter ao menos 2 caracteres.' });
      continue;
    }

    const email = getCol(cols, 'email');
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      ignorados += 1;
      erros.push({ linha, motivo: `E-mail inválido (${email}).` });
      continue;
    }

    const rawCep = getCol(cols, 'cep');
    const cepDigits = rawCep ? onlyDigits(rawCep) : null;
    if (rawCep && cepDigits?.length !== 8) {
      ignorados += 1;
      erros.push({ linha, motivo: `CEP inválido (${rawCep}).` });
      continue;
    }

    const rawUf = getCol(cols, 'uf');
    const uf = rawUf ? rawUf.toUpperCase() : null;
    if (uf && !/^[A-Z]{2}$/.test(uf)) {
      ignorados += 1;
      erros.push({ linha, motivo: `UF inválida (${rawUf}).` });
      continue;
    }

    if (deduped.has(digits)) {
      ignorados += 1;
      erros.push({
        linha,
        motivo: `Documento ${digits} duplicado no arquivo (mantida a primeira ocorrência).`,
      });
      continue;
    }

    deduped.set(digits, {
      linha,
      codigoErp: getCol(cols, 'codigo_erp'),
      tipo,
      papel,
      documento: digits,
      razaoSocial: razaoSocial.slice(0, 200),
      nomeFantasia: getCol(cols, 'nome_fantasia')?.slice(0, 200) ?? null,
      telefone: getCol(cols, 'telefone')?.slice(0, 30) ?? null,
      email: email?.slice(0, 160) ?? null,
      cep: cepDigits,
      logradouro: getCol(cols, 'logradouro')?.slice(0, 200) ?? null,
      numero: getCol(cols, 'numero')?.slice(0, 30) ?? null,
      complemento: getCol(cols, 'complemento')?.slice(0, 120) ?? null,
      bairro: getCol(cols, 'bairro')?.slice(0, 120) ?? null,
      cidade: getCol(cols, 'cidade')?.slice(0, 120) ?? null,
      uf,
    });
  }

  return {
    totalLinhas: dataLines.length,
    validos: Array.from(deduped.values()),
    ignorados,
    erros,
  };
}
