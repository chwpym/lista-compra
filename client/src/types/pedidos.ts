import type { PaginationMeta } from '@/types/pessoas';

export type StatusPedido = 'ABERTO' | 'PARCIAL' | 'CONCLUIDO' | 'CANCELADO';
export type StatusPedidoFilter = StatusPedido | 'TODOS';
export type StatusPedidoItem =
  | 'PENDENTE'
  | 'PARCIAL'
  | 'RECEBIDO'
  | 'DEVOLVIDO_LISTA'
  | 'CANCELADO';

export interface PedidoResumo {
  totalItens: number;
  itensRecebidosCompletos: number;
  totalQuantidadePedida: number;
  totalQuantidadeRecebida: number;
  percentualRecebido: number;
  valorTotalEstimado: number | null;
}

export interface PedidoFornecedorResumo {
  id: string;
  tipo: 'PJ' | 'PF';
  papel?: 'FORNECEDOR' | 'CLIENTE' | 'AMBOS';
  documento: string;
  razaoSocial: string;
  nomeFantasia: string | null;
  telefone?: string | null;
  email?: string | null;
}

export interface PedidoListItem {
  id: string;
  numero: number;
  empresaId: string;
  fornecedorId: string;
  status: StatusPedido;
  observacao: string | null;
  criadoPorId: string;
  createdAt: string;
  updatedAt: string;
  fornecedor: PedidoFornecedorResumo;
  criadoPor: {
    id: string;
    nome: string;
  };
  _count: {
    itens: number;
    xmlImportacoes: number;
  };
  resumo: PedidoResumo;
}

export interface PedidosListResponse {
  items: PedidoListItem[];
  pagination: PaginationMeta;
}

export interface PedidoItemDetalhe {
  id: string;
  pedidoId: string;
  produtoId: string | null;
  descricaoSnapshot: string;
  quantidadePedida: number;
  quantidadeRecebida: number;
  saldoFaltante: number;
  valorUnitario: number | null;
  status: StatusPedidoItem;
  createdAt: string;
  updatedAt: string;
  produto: {
    id: string;
    codigoErp: string | null;
    codigoFabricante: string | null;
    ean: string | null;
    marca: string | null;
    descricao: string;
    aplicacao: string | null;
    unidade: string;
  } | null;
  vinculoFornecedor: {
    codigoFornecedor: string;
    ultimoValorCompra: number | null;
    fatorConversao: number;
  } | null;
  listaCompraOrigem: Array<{
    id: string;
    urgente: boolean;
    observacao: string | null;
    createdAt: string;
    criadoPor: {
      id: string;
      nome: string;
    };
  }>;
}

export interface PedidoXmlImportacaoRef {
  id: string;
  numeroNf: string;
  serie: string;
  chaveAcesso: string;
  dataEmissao: string;
  valorTotal: number;
  status: 'PENDENTE_CONFERENCIA' | 'CONFERIDO';
  conferidoEm: string | null;
}

export interface PedidoDetalhe {
  id: string;
  numero: number;
  empresaId: string;
  fornecedorId: string;
  status: StatusPedido;
  observacao: string | null;
  criadoPorId: string;
  createdAt: string;
  updatedAt: string;
  empresa: {
    id: string;
    codigoErp: string;
    razaoSocial: string;
  };
  fornecedor: PedidoFornecedorResumo;
  criadoPor: {
    id: string;
    nome: string;
  };
  itens: PedidoItemDetalhe[];
  xmlImportacoes: PedidoXmlImportacaoRef[];
  resumo: PedidoResumo;
  podeCancelar: boolean;
}

export interface SugestaoFornecedorItem {
  id: string;
  produtoId: string;
  fornecedorId: string;
  codigoFornecedor: string;
  fatorConversao: number;
  dataUltimaCompra: string | null;
  dataUltimaEntrada: string | null;
  ultimoValorCompra: number | null;
}

export interface CreatePedidoPayload {
  empresaId: string;
  fornecedorId: string;
  observacao?: string | null;
  listaItemIds?: string[];
  itensLista?: Array<{
    listaItemId: string;
    quantidadePedida?: number;
    valorUnitario?: number | null;
  }>;
  itensExtras?: Array<{
    produtoId?: string | null;
    codigo?: string | null;
    marca?: string | null;
    descricao?: string | null;
    quantidadePedida: number;
    valorUnitario?: number | null;
  }>;
}
