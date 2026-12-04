import type { PaginationMeta } from '@/types/pessoas';
import type { StatusPedido, StatusPedidoItem } from '@/types/pedidos';

export type StatusXmlImportacao = 'PENDENTE_CONFERENCIA' | 'CONFERIDO';
export type StatusXmlFilter = StatusXmlImportacao | 'TODOS';

export type MatchTipo =
  | 'EXATO_FORNECEDOR'
  | 'MANUAL'
  | 'SUGESTAO_EAN'
  | 'SUGESTAO_CODIGO'
  | 'SEM_VINCULO';

export type OrigemSugestao = 'EAN' | 'CODIGO';
export type AcaoSaldo = 'DEVOLVER_LISTA' | 'AGUARDAR_NF' | 'ENCERRAR';

export interface XmlFornecedorResumo {
  id: string;
  tipo: 'PJ' | 'PF';
  documento: string;
  razaoSocial: string;
  nomeFantasia: string | null;
  telefone: string | null;
  cidade: string | null;
  uf: string | null;
}

export interface XmlProdutoResumo {
  id: string;
  codigoErp: string | null;
  codigoFabricante: string | null;
  ean: string | null;
  marca: string | null;
  descricao: string;
  unidade: string;
  ativo: boolean;
}

export interface XmlPedidoRef {
  id: string;
  numero: number;
  status: StatusPedido;
}

export interface XmlPedidoDisponivel extends XmlPedidoRef {
  createdAt: string;
  totalItens: number;
}

export interface XmlPedidoItemDetalhe {
  id: string;
  produtoId: string | null;
  descricaoSnapshot: string;
  quantidadePedida: number;
  quantidadeRecebida: number;
  saldoFaltante: number;
  valorUnitario: number | null;
  status: StatusPedidoItem;
  produto: XmlProdutoResumo | null;
}

export interface XmlPedidoDetalhe extends XmlPedidoRef {
  createdAt: string;
  itens: XmlPedidoItemDetalhe[];
}

export interface XmlSugestaoProduto {
  produto: XmlProdutoResumo;
  origemSugestao: OrigemSugestao;
  fatorConversaoSugerido: number;
}

export interface XmlItemDetalhe {
  id: string;
  numeroItemXml: number;
  cProd: string;
  cEan: string | null;
  xProd: string;
  uCom: string;
  qCom: number;
  vUnCom: number;
  vProd: number;
  produtoId: string | null;
  produto: XmlProdutoResumo | null;
  pedidoItemId: string | null;
  fatorConversao: number;
  quantidadeConvertida: number;
  matchTipo: MatchTipo;
  sugestaoProduto: XmlSugestaoProduto | null;
}

export interface XmlListItem {
  id: string;
  empresaId: string;
  fornecedorId: string;
  pedidoId: string | null;
  chaveAcesso: string;
  numeroNf: string;
  serie: string;
  dataEmissao: string;
  valorTotal: number;
  status: StatusXmlImportacao;
  conferidoEm: string | null;
  createdAt: string;
  fornecedor: XmlFornecedorResumo;
  pedido: XmlPedidoRef | null;
  totalItens: number;
  resumoVinculos: {
    total: number;
    vinculados: number;
    semVinculo: number;
  };
}

export interface XmlListResponse {
  items: XmlListItem[];
  pagination: PaginationMeta;
}

export interface XmlDetalhe {
  id: string;
  empresaId: string;
  fornecedorId: string;
  pedidoId: string | null;
  chaveAcesso: string;
  numeroNf: string;
  serie: string;
  dataEmissao: string;
  valorTotal: number;
  status: StatusXmlImportacao;
  conferidoEm: string | null;
  createdAt: string;
  importadoPor: { id: string; nome: string };
  fornecedor: XmlFornecedorResumo;
  fornecedorCriadoPeloXml: boolean;
  pedido: XmlPedidoDetalhe | null;
  pedidosDisponiveisFornecedor: XmlPedidoDisponivel[];
  itens: XmlItemDetalhe[];
  resumoVinculos: {
    total: number;
    vinculados: number;
    sugestoes: number;
    semVinculo: number;
  };
}

export interface ImportarXmlResponse {
  xml: XmlDetalhe;
  fornecedorCriadoAutomaticamente: boolean;
}

export interface ConfirmarXmlPayload {
  empresaId: string;
  itens: Array<{
    xmlItemId: string;
    produtoId: string | null;
    ignorar?: boolean;
    pedidoItemId?: string | null;
    fatorConversao: number;
  }>;
  decisoesSaldo: Array<{
    pedidoItemId: string;
    acao: AcaoSaldo;
  }>;
}

export interface ConfirmarXmlResponse {
  xmlId: string;
  fornecedoresAtualizados: number;
  pedidoId: string | null;
  pedidoStatus: StatusPedido | null;
  itensRecebidos: number;
  itensDevolvidosLista: number;
  itensAguardando: number;
  itensEncerrados: number;
  itensIgnorados: number;
}
