export interface DashboardKpis {
  itensAComprar: number;
  itensUrgentes: number;
  pedidosAbertos: number;
  pedidosParciais: number;
  produtosAbaixoMinimo: number;
  produtosSemCodigoErp: number;
  xmlsPendentes: number;
}

export interface DashboardListaItem {
  id: string;
  descricao: string;
  codigo: string | null;
  marca: string | null;
  quantidade: number | null;
  unidade: string;
  urgente: boolean;
  observacao: string | null;
  criadoPorNome: string;
  createdAt: string;
}

export interface DashboardPedidoEmAndamento {
  id: string;
  numero: number;
  fornecedorNome: string;
  status: 'ABERTO' | 'PARCIAL';
  totalItens: number;
  itensRecebidos: number;
  percentualRecebido: number;
  valorTotalEstimado: number | null;
  createdAt: string;
}

export interface DashboardResponse {
  kpis: DashboardKpis;
  itensRecentesLista: DashboardListaItem[];
  pedidosEmAndamento: DashboardPedidoEmAndamento[];
}
