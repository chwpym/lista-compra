export interface HistoricoPrecoResumo {
  totalEntradas: number;
  menorPreco: number | null;
  maiorPreco: number | null;
  ultimoPreco: number | null;
  melhorFornecedorNome: string | null;
}

export interface ComparativoFornecedorItem {
  fornecedorId: string;
  fornecedorNome: string;
  documento: string;
  codigoFornecedor: string;
  ultimoValorUnitario: number;
  menorValorUnitario: number;
  maiorValorUnitario: number;
  valorMedioPonderado: number;
  quantidadeTotalComprada: number;
  totalEntradas: number;
  dataUltimaCompra: string;
  isMelhorPreco: boolean;
}

export interface HistoricoEntradaItem {
  itemId: string;
  xmlImportacaoId: string;
  numeroNf: string;
  serie: string;
  dataEmissao: string;
  fornecedorId: string;
  fornecedorNome: string;
  fornecedorDocumento: string;
  codigoFornecedor: string;
  uCom: string;
  qCom: number;
  fatorConversao: number;
  quantidadeConvertida: number;
  valorUnitarioConvertido: number;
  valorTotal: number;
  variacaoPercentual: number | null;
}

export interface HistoricoPrecosProdutoResponse {
  resumo: HistoricoPrecoResumo;
  comparativoFornecedores: ComparativoFornecedorItem[];
  historicoEntradas: HistoricoEntradaItem[];
}

export interface RelatorioPeriodo {
  dataInicio: string;
  dataFim: string;
}

export interface RelatorioComprasResumoGeral {
  totalNotas: number;
  totalItensComprados: number;
  valorTotalComprado: number;
  ticketMedioNota: number;
  fornecedoresAtendidos: number;
}

export interface RelatorioPorFornecedorItem {
  fornecedorId: string;
  fornecedorNome: string;
  documento: string;
  totalNotas: number;
  totalItens: number;
  valorTotal: number;
  participacaoPercentual: number;
  dataUltimaCompra: string;
}

export interface RelatorioTopProdutoItem {
  produtoId: string;
  codigoErp: string | null;
  marca: string | null;
  descricao: string;
  unidade: string;
  quantidadeTotal: number;
  valorTotal: number;
  precoMedioUnitario: number;
  ultimoPreco: number;
  totalCompras: number;
}

export interface RelatorioNotaResumo {
  id: string;
  numeroNf: string;
  serie: string;
  dataEmissao: string;
  valorTotal: number;
  fornecedorId: string;
  fornecedorNome: string;
  fornecedorDocumento: string;
  pedidoId: string | null;
  pedidoNumero: number | null;
  totalItens: number;
}

export interface RelatorioComprasResponse {
  periodo: RelatorioPeriodo;
  resumoGeral: RelatorioComprasResumoGeral;
  porFornecedor: RelatorioPorFornecedorItem[];
  topProdutos: RelatorioTopProdutoItem[];
  notas: RelatorioNotaResumo[];
}
