export interface EntradaHistoricoPrecoInput {
  itemId: string;
  xmlImportacaoId: string;
  numeroNf: string;
  serie: string;
  dataEmissao: Date | string;
  fornecedorId: string;
  fornecedorNome: string;
  fornecedorDocumento: string;
  codigoFornecedor: string;
  uCom: string;
  qCom: number;
  vUnCom: number;
  vProd: number;
  fatorConversao: number;
  quantidadeConvertida: number;
}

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

export interface HistoricoPrecosProdutoResult {
  resumo: HistoricoPrecoResumo;
  comparativoFornecedores: ComparativoFornecedorItem[];
  historicoEntradas: HistoricoEntradaItem[];
}

export interface ItemNotaRelatorioInput {
  id: string;
  numeroItemXml: number;
  cProd: string;
  xProd: string;
  uCom: string;
  qCom: number;
  vUnCom: number;
  vProd: number;
  fatorConversao: number;
  quantidadeConvertida: number;
  produtoId: string | null;
  produtoCodigoErp: string | null;
  produtoMarca: string | null;
  produtoDescricao: string | null;
  produtoUnidade: string | null;
}

export interface NotaRelatorioInput {
  id: string;
  numeroNf: string;
  serie: string;
  dataEmissao: Date | string;
  valorTotal: number;
  conferidoEm: Date | string | null;
  fornecedorId: string;
  fornecedorNome: string;
  fornecedorDocumento: string;
  pedidoId: string | null;
  pedidoNumero: number | null;
  itens: ItemNotaRelatorioInput[];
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

export interface RelatorioComprasResult {
  resumoGeral: RelatorioComprasResumoGeral;
  porFornecedor: RelatorioPorFornecedorItem[];
  topProdutos: RelatorioTopProdutoItem[];
  notas: RelatorioNotaResumo[];
}

export interface LinhaCsvRelatorioCompras {
  dataEmissao: Date | string;
  numeroNf: string;
  serie: string;
  fornecedorNome: string;
  fornecedorDocumento: string;
  codigoErp: string | null;
  marca: string | null;
  produtoDescricao: string;
  codigoFornecedor: string;
  quantidadeConvertida: number;
  unidade: string;
  valorUnitarioConvertido: number;
  valorTotal: number;
}
