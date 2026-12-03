export type TipoPessoa = 'PJ' | 'PF';
export type PapelPessoa = 'FORNECEDOR' | 'CLIENTE' | 'AMBOS';

export interface Pessoa {
  id: string;
  tipo: TipoPessoa;
  papel: PapelPessoa;
  documento: string;
  razaoSocial: string;
  nomeFantasia: string | null;
  telefone: string | null;
  email: string | null;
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
  tipo: TipoPessoa;
  papel: PapelPessoa;
  documento: string;
  razaoSocial: string;
  nomeFantasia?: string | null;
  telefone?: string | null;
  email?: string | null;
}
