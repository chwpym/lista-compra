import { formatCep, isValidCnpj, isValidCpf, maskTelefoneInput, onlyDigits } from '@/lib/formatters';
import type { PessoaEnderecoDraft } from '@/components/pessoas/PessoaEnderecoSection';
import type { PapelPessoa, Pessoa, PessoaPayload, TipoPessoa } from '@/types/pessoas';

export const EMPTY_ENDERECO: PessoaEnderecoDraft = {
  cep: '',
  logradouro: '',
  numero: '',
  complemento: '',
  bairro: '',
  cidade: '',
  uf: '',
};

export function hasAnyEndereco(e: PessoaEnderecoDraft): boolean {
  return Boolean(e.cep || e.logradouro || e.numero || e.bairro || e.cidade || e.uf);
}

export function buildInitialEndereco(pessoa: Pessoa | null): PessoaEnderecoDraft {
  if (!pessoa) return EMPTY_ENDERECO;
  return {
    cep: pessoa.cep ? formatCep(pessoa.cep) : '',
    logradouro: pessoa.logradouro ?? '',
    numero: pessoa.numero ?? '',
    complemento: pessoa.complemento ?? '',
    bairro: pessoa.bairro ?? '',
    cidade: pessoa.cidade ?? '',
    uf: pessoa.uf ?? '',
  };
}

export function validatePessoaDocumento(rawValue: string, currentTipo: TipoPessoa): string | null {
  const digits = onlyDigits(rawValue);
  if (digits.length === 0) {
    return currentTipo === 'PJ' ? 'Informe o CNPJ.' : 'Informe o CPF.';
  }
  if (currentTipo === 'PJ' && !isValidCnpj(digits)) {
    return 'CNPJ inválido. Verifique os 14 dígitos.';
  }
  if (currentTipo === 'PF' && !isValidCpf(digits)) {
    return 'CPF inválido. Verifique os 11 dígitos.';
  }
  return null;
}

export function buildPessoaPayload(params: {
  codigoErp: string;
  tipo: TipoPessoa;
  papel: PapelPessoa;
  documento: string;
  razaoSocial: string;
  nomeFantasia: string;
  telefone: string;
  email: string;
  endereco: PessoaEnderecoDraft;
}): { payload?: PessoaPayload; error?: string; cepError?: string } {
  if (params.razaoSocial.trim().length < 2) {
    return { error: 'Informe a Razão Social ou Nome completo.' };
  }

  const cepDigits = onlyDigits(params.endereco.cep);
  if (params.endereco.cep.trim() && cepDigits.length !== 8) {
    return { cepError: 'CEP inválido. Informe 8 dígitos ou deixe em branco.' };
  }

  return {
    payload: {
      codigoErp: params.codigoErp.trim() || null,
      tipo: params.tipo,
      papel: params.papel,
      documento: onlyDigits(params.documento),
      razaoSocial: params.razaoSocial.trim(),
      nomeFantasia: params.nomeFantasia.trim() || null,
      telefone: params.telefone.trim() || null,
      email: params.email.trim() || null,
      cep: cepDigits.length === 8 ? cepDigits : null,
      logradouro: params.endereco.logradouro.trim() || null,
      numero: params.endereco.numero.trim() || null,
      complemento: params.endereco.complemento.trim() || null,
      bairro: params.endereco.bairro.trim() || null,
      cidade: params.endereco.cidade.trim() || null,
      uf: params.endereco.uf.trim().toUpperCase() || null,
    },
  };
}

export function formatTelefoneSafe(value: string | null | undefined): string {
  return value ? maskTelefoneInput(value) : '';
}
