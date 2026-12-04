import type {
  Prisma,
  StatusListaCompra,
  StatusPedido,
  StatusPedidoItem,
  StatusXmlImportacao,
} from '@prisma/client';
import type { PlanoConferencia } from './xml-conferencia-regras';

type DecimalLike = Prisma.Decimal | number;

export const xmlConferenciaSelect = {
  id: true,
  empresaId: true,
  fornecedorId: true,
  dataEmissao: true,
  status: true,
  itens: {
    select: { id: true, numeroItemXml: true, cProd: true, qCom: true, vUnCom: true },
    orderBy: { numeroItemXml: 'asc' },
  },
  pedido: {
    select: {
      id: true,
      status: true,
      itens: {
        select: {
          id: true,
          produtoId: true,
          descricaoSnapshot: true,
          quantidadePedida: true,
          quantidadeRecebida: true,
          status: true,
          listaCompraItens: {
            select: {
              id: true,
              empresaId: true,
              produtoId: true,
              codigoLivre: true,
              marcaLivre: true,
              descricaoLivre: true,
              aplicacaoLivre: true,
              urgente: true,
              observacao: true,
              status: true,
            },
          },
        },
        orderBy: { createdAt: 'asc' },
      },
    },
  },
} satisfies Prisma.XmlImportacaoSelect;

export interface XmlConferenciaRecord {
  id: string;
  empresaId: string;
  fornecedorId: string;
  dataEmissao: Date;
  status: StatusXmlImportacao;
  itens: Array<{ id: string; numeroItemXml: number; cProd: string; qCom: DecimalLike; vUnCom: DecimalLike }>;
  pedido: {
    id: string;
    status: StatusPedido;
    itens: Array<{
      id: string;
      produtoId: string | null;
      descricaoSnapshot: string;
      quantidadePedida: DecimalLike;
      quantidadeRecebida: DecimalLike;
      status: StatusPedidoItem;
      listaCompraItens: Array<{
        id: string;
        empresaId: string;
        produtoId: string | null;
        codigoLivre: string | null;
        marcaLivre: string | null;
        descricaoLivre: string | null;
        aplicacaoLivre: string | null;
        urgente: boolean;
        observacao: string | null;
        status: StatusListaCompra;
      }>;
    }>;
  } | null;
}

type ProdutoFornecedorDados = Omit<PlanoConferencia['produtoFornecedor'][number], 'codigoFornecedor'>;

/** Subconjunto estrutural do Prisma TransactionClient usado na conferência (permite mocks em teste). */
export interface ConferenciaTxClient {
  xmlImportacao: {
    findFirst(args: {
      where: { id: string; empresaId?: string };
      select: typeof xmlConferenciaSelect;
    }): Promise<XmlConferenciaRecord | null>;
    updateMany(args: {
      where: { id: string; status: StatusXmlImportacao };
      data: { status: StatusXmlImportacao; conferidoEm: Date };
    }): Promise<{ count: number }>;
  };
  xmlImportacaoItem: {
    update(args: {
      where: { id: string };
      data: Omit<PlanoConferencia['itensXml'][number], 'id'>;
      select: { id: true };
    }): Promise<{ id: string }>;
  };
  produto: {
    findMany(args: { where: { id: { in: string[] } }; select: { id: true } }): Promise<Array<{ id: string }>>;
  };
  produtoFornecedor: {
    upsert(args: {
      where: { fornecedorId_codigoFornecedor: { fornecedorId: string; codigoFornecedor: string } };
      create: ProdutoFornecedorDados & { fornecedorId: string; codigoFornecedor: string };
      update: ProdutoFornecedorDados;
      select: { id: true };
    }): Promise<{ id: string }>;
  };
  pedidoItem: {
    update(args: {
      where: { id: string };
      data: { quantidadeRecebida: number; status: StatusPedidoItem; produtoId?: string };
      select: { id: true };
    }): Promise<{ id: string }>;
  };
  listaCompraItem: {
    updateMany(args: {
      where: { id: { in: string[] } };
      data: { status: StatusListaCompra };
    }): Promise<{ count: number }>;
    create(args: { data: PlanoConferencia['listaNovos'][number]; select: { id: true } }): Promise<{ id: string }>;
  };
  pedido: {
    update(args: {
      where: { id: string };
      data: { status: StatusPedido };
      select: { id: true };
    }): Promise<{ id: string }>;
  };
}
