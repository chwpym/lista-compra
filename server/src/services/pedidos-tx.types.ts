import type { Prisma, StatusListaCompra, StatusPedido, StatusPedidoItem } from '@prisma/client';

export interface GerarPedidoListaItemInput {
  listaItemId: string;
  quantidadePedida?: number;
  valorUnitario?: number | null;
}

export interface GerarPedidoExtraItemInput {
  produtoId?: string | null;
  codigo?: string | null;
  marca?: string | null;
  descricao?: string | null;
  quantidadePedida: number;
  valorUnitario?: number | null;
}

export interface ListaCompraItemTxRecord {
  id: string;
  empresaId: string;
  produtoId: string | null;
  codigoLivre: string | null;
  marcaLivre: string | null;
  descricaoLivre: string | null;
  quantidade: Prisma.Decimal | number | null;
  status: StatusListaCompra;
  produto: {
    id: string;
    codigoErp: string | null;
    codigoFabricante: string | null;
    marca: string | null;
    descricao: string;
  } | null;
}

export interface ProdutoTxRecord {
  id: string;
  codigoErp: string | null;
  codigoFabricante: string | null;
  marca: string | null;
  descricao: string;
}

export interface PedidosTxClient {
  listaCompraItem: {
    findMany(args: {
      where: { id: { in: string[] } };
      include: {
        produto: {
          select: {
            id: true;
            codigoErp: true;
            codigoFabricante: true;
            marca: true;
            descricao: true;
          };
        };
      };
    }): Promise<ListaCompraItemTxRecord[]>;
    updateMany(args: {
      where: {
        id: string | { in: string[] };
        empresaId?: string;
        status?: StatusListaCompra;
      };
      data: {
        status: StatusListaCompra;
        pedidoItemId?: string | null;
      };
    }): Promise<{ count: number }>;
  };
  produto: {
    findMany(args: {
      where: { id: { in: string[] } };
      select: {
        id: true;
        codigoErp: true;
        codigoFabricante: true;
        marca: true;
        descricao: true;
      };
    }): Promise<ProdutoTxRecord[]>;
  };
  pedido: {
    create(args: {
      data: {
        empresaId: string;
        fornecedorId: string;
        observacao: string | null;
        status: StatusPedido;
        criadoPorId: string;
      };
      select: { id: true };
    }): Promise<{ id: string }>;
    findFirst(args: {
      where: { id: string; empresaId?: string };
      include: {
        itens: {
          include: {
            listaCompraItens: {
              select: { id: true };
            };
          };
        };
      };
    }): Promise<{
      id: string;
      status: StatusPedido;
      itens: Array<{
        id: string;
        quantidadeRecebida: Prisma.Decimal | number;
        listaCompraItens: Array<{ id: string }>;
      }>;
    } | null>;
    update(args: {
      where: { id: string };
      data: { status: StatusPedido };
    }): Promise<unknown>;
  };
  pedidoItem: {
    create(args: {
      data: {
        pedidoId: string;
        produtoId: string | null;
        descricaoSnapshot: string;
        quantidadePedida: number;
        quantidadeRecebida: number;
        valorUnitario: number | null;
        status: StatusPedidoItem;
      };
      select: { id: true };
    }): Promise<{ id: string }>;
    updateMany(args: {
      where: { pedidoId: string };
      data: { status: StatusPedidoItem };
    }): Promise<{ count: number }>;
  };
}
