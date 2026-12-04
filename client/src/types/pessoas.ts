export type TipoPessoa = 'PJ' | 'PF';
export type PapelPessoa = 'FORNECEDOR' | 'CLIENTE' | 'AMBOS';

export interface Pessoa {
  id: string;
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
  ativo: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PaginationMeta {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface PessoasListResponse {
  items: Pessoa[];
  pagination: PaginationMeta;
}

export interface PessoaPayload {
  codigoErp?: string | null;
  tipo: TipoPessoa;
  papel: PapelPessoa;
  documento: string;
  razaoSocial: string;
  nomeFantasia?: string | null;
  telefone?: string | null;
  email?: string | null;
  cep?: string | null;
  logradouro?: string | null;
  numero?: string | null;
  complemento?: string | null;
  bairro?: string | null;
  cidade?: string | null;
  uf?: string | null;
}

export interface ConsultaCnpjResponse {
  dados: {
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
  };
}

export interface ConsultaCepResponse {
  dados: {
    cep: string;
    logradouro: string | null;
    complemento: string | null;
    bairro: string | null;
    cidade: string | null;
    uf: string | null;
  };
}

export interface ImportacaoPessoasCsvResumo {
  totalLinhas: number;
  criados: number;
  atualizados: number;
  ignorados: number;
  erros: Array<{
    linha: number;
    motivo: string;
  }>;
}
