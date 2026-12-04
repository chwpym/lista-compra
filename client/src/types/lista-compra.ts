import type { PaginationMeta } from '@/types/pessoas';
import type { Produto } from '@/types/produtos';

export type StatusListaCompra =
  | 'A_COMPRAR'
  | 'EM_PEDIDO'
  | 'CONCLUIDO'
  | 'CANCELADO';

export type StatusListaCompraFilter = StatusListaCompra | 'TODOS';

export interface ListaCompraPedidoRef {
  id: string;
  pedidoId: string;
  quantidadePedida: number;
  quantidadeRecebida: number;
  valorUnitario: number | null;
  status: string;
  pedido: {
    id: string;
    numero: number;
    status: string;
    fornecedor: {
      id: string;
      razaoSocial: string;
      nomeFantasia: string | null;
    };
  };
}

export interface ListaCompraItem {
  id: string;
  empresaId: string;
  produtoId: string | null;
  codigoLivre: string | null;
  marcaLivre: string | null;
  descricaoLivre: string | null;
  aplicacaoLivre: string | null;
  quantidade: number | null;
  urgente: boolean;
  observacao: string | null;
  status: StatusListaCompra;
  criadoPorId: string;
  pedidoItemId: string | null;
  origemPedidoItemId: string | null;
  createdAt: string;
  updatedAt: string;
  criadoPor: {
    id: string;
    nome: string;
  };
  produto: Omit<Produto, 'createdAt' | 'updatedAt'> | null;
  pedidoItem: ListaCompraPedidoRef | null;
  origemPedidoItem: {
    id: string;
    pedidoId: string;
    pedido: {
      id: string;
      numero: number;
    };
  } | null;
}

export interface ListaCompraListResponse {
  items: ListaCompraItem[];
  pagination: PaginationMeta;
}

export interface ListaCompraResumo {
  aComprar: number;
  urgentes: number;
  emPedido: number;
  concluidos: number;
  cancelados: number;
  todos: number;
}

export interface CreateListaCompraPayload {
  empresaId: string;
  produtoId?: string | null;
  codigoLivre?: string | null;
  marcaLivre?: string | null;
  descricaoLivre?: string | null;
  aplicacaoLivre?: string | null;
  quantidade?: number | null;
  urgente: boolean;
  observacao?: string | null;
  cadastrarProduto?: boolean;
}

export interface CreateListaCompraLoteItemPayload {
  produtoId: string;
  quantidade?: number | null;
  urgente?: boolean;
  observacao?: string | null;
}

export interface CreateListaCompraLotePayload {
  empresaId: string;
  itens: CreateListaCompraLoteItemPayload[];
}

export interface CreateListaCompraLoteResponse {
  totalAdicionados: number;
  items: ListaCompraItem[];
}

export interface UpdateListaCompraPayload {
  empresaId?: string;
  codigoLivre?: string | null;
  marcaLivre?: string | null;
  descricaoLivre?: string | null;
  aplicacaoLivre?: string | null;
  quantidade?: number | null;
  urgente?: boolean;
  observacao?: string | null;
}
