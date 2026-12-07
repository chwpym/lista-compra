import type { PaginationMeta } from '@/types/pessoas';

export interface FornecedorResumo {
  id: string;
  razaoSocial: string;
  nomeFantasia: string | null;
  documento: string;
}

export interface ProdutoFornecedor {
  id: string;
  produtoId: string;
  fornecedorId: string;
  codigoFornecedor: string;
  fatorConversao: number;
  dataUltimaCompra: string | null;
  dataUltimaEntrada: string | null;
  ultimoValorCompra: number | null;
  createdAt: string;
  updatedAt: string;
  fornecedor: FornecedorResumo;
}

export interface Produto {
  id: string;
  codigoErp: string | null;
  codigoFabricante: string | null;
  ean: string | null;
  marca: string | null;
  descricao: string;
  aplicacao: string | null;
  unidade: string;
  estoqueErp: number | null;
  estoqueMinimo: number | null;
  precoVendaErp: number | null;
  custoMedioErp: number | null;
  ativo: boolean;
  createdAt: string;
  updatedAt: string;
  _count?: {
    fornecedores: number;
  };
}

export interface ProdutoDetalhe extends Produto {
  fornecedores: ProdutoFornecedor[];
}

export interface ProdutosListResponse {
  items: Produto[];
  pagination: PaginationMeta;
}

export interface ProdutoPayload {
  codigoErp?: string | null;
  codigoFabricante?: string | null;
  ean?: string | null;
  marca?: string | null;
  descricao: string;
  aplicacao?: string | null;
  unidade?: string;
  estoqueMinimo?: number | null;
}

export interface SugestaoReposicaoItem {
  produto: Produto;
  estoqueErp: number | null;
  estoqueMinimo: number;
  quantidadeSugerida: number;
  jaNaLista: boolean;
  jaEmPedido: boolean;
}

export interface SugestoesReposicaoResponse {
  items: SugestaoReposicaoItem[];
  pagination: PaginationMeta;
}

export type FormatoImportacaoProdutos = 'TXT_DINAMICO' | 'TXT_SIMPLIFICADO' | 'CSV';

export interface ImportacaoErpResumo {
  formatoDetectado: FormatoImportacaoProdutos;
  totalLinhasLidas: number;
  totalValidos: number;
  criados: number;
  atualizados: number;
  ignorados: number;
  duracaoMs: number;
}
