import {
  Prisma,
  StatusListaCompra,
  StatusPedido,
  StatusPedidoItem,
} from '@prisma/client';
import { decimalToNumber, normalizeOptionalString } from '../lib/documento';
import { AppError } from '../lib/errors';

export interface SnapshotInput {
  produto?: {
    marca?: string | null;
    descricao: string;
    codigoErp?: string | null;
    codigoFabricante?: string | null;
  } | null;
  marcaLivre?: string | null;
  descricaoLivre?: string | null;
  codigoLivre?: string | null;
  marca?: string | null;
  descricao?: string | null;
  codigo?: string | null;
}

export function buildDescricaoSnapshot(input: SnapshotInput): string {
  if (input.produto) {
    const marca = normalizeOptionalString(input.produto.marca);
    const descricao = input.produto.descricao.trim();
    const codigo =
      normalizeOptionalString(input.produto.codigoErp) ??
      normalizeOptionalString(input.produto.codigoFabricante);

    const base = marca ? `[${marca}] ${descricao}` : descricao;
    if (codigo && descricao.toUpperCase() !== codigo.toUpperCase()) {
      return `${base} (${codigo})`;
    }
    return base;
  }

  const marca = normalizeOptionalString(input.marcaLivre ?? input.marca);
  const codigo = normalizeOptionalString(input.codigoLivre ?? input.codigo);
  const descricao =
    normalizeOptionalString(input.descricaoLivre ?? input.descricao) ??
    codigo ??
    'Item avulso';

  const base = marca ? `[${marca}] ${descricao}` : descricao;
  if (codigo && descricao.toUpperCase() !== codigo.toUpperCase()) {
    return `${base} (${codigo})`;
  }
  return base;
}

export interface ListaItemValidacao {
  id: string;
  empresaId: string;
  status: StatusListaCompra;
}

export function validateListaItensParaPedido(params: {
  requestedIds: string[];
  foundItems: ListaItemValidacao[];
  empresaId: string;
}): void {
  const uniqueRequestedIds = Array.from(new Set(params.requestedIds));
  const byId = new Map(params.foundItems.map((item) => [item.id, item]));

  for (const id of uniqueRequestedIds) {
    const item = byId.get(id);
    if (!item) {
      throw new AppError(
        409,
        'Um ou mais itens selecionados não foram encontrados na lista de compras.',
        'LISTA_ITEM_NAO_ENCONTRADO',
      );
    }

    if (item.empresaId !== params.empresaId) {
      throw new AppError(
        409,
        'Um ou mais itens selecionados pertencem a outra empresa.',
        'LISTA_ITEM_EMPRESA_INVALIDA',
      );
    }

    if (item.status !== StatusListaCompra.A_COMPRAR) {
      throw new AppError(
        409,
        'Um ou mais itens selecionados já foram incluídos em outro pedido ou cancelados. Atualize a lista.',
        'LISTA_ITEM_CONFLITO',
      );
    }
  }
}

export interface PedidoStatusValidacao {
  status: StatusPedido;
  itens: Array<{
    quantidadeRecebida: Prisma.Decimal | number;
  }>;
}

export function assertPedidoPodeSerCancelado(pedido: PedidoStatusValidacao): void {
  if (pedido.status !== StatusPedido.ABERTO) {
    throw new AppError(
      409,
      'Somente pedidos com status ABERTO podem ser cancelados.',
      'PEDIDO_NAO_CANCELAVEL',
    );
  }

  const possuiRecebimento = pedido.itens.some(
    (item) => (decimalToNumber(item.quantidadeRecebida) ?? 0) > 0,
  );

  if (possuiRecebimento) {
    throw new AppError(
      409,
      'Este pedido já possui quantidades recebidas e não pode ser cancelado.',
      'PEDIDO_COM_RECEBIMENTO',
    );
  }
}

export function assertPedidoPermiteEditarItens(pedido: PedidoStatusValidacao): void {
  if (pedido.status !== StatusPedido.ABERTO) {
    throw new AppError(
      409,
      'Somente pedidos com status ABERTO permitem alterar itens.',
      'PEDIDO_NAO_EDITAVEL',
    );
  }

  const possuiRecebimento = pedido.itens.some(
    (item) => (decimalToNumber(item.quantidadeRecebida) ?? 0) > 0,
  );

  if (possuiRecebimento) {
    throw new AppError(
      409,
      'Este pedido já possui quantidades recebidas e não permite alterar itens.',
      'PEDIDO_COM_RECEBIMENTO',
    );
  }
}

export interface PedidoResumo {
  totalItens: number;
  itensRecebidosCompletos: number;
  totalQuantidadePedida: number;
  totalQuantidadeRecebida: number;
  percentualRecebido: number;
  valorTotalEstimado: number | null;
}

export function calcularResumoPedido(
  itens: Array<{
    quantidadePedida: Prisma.Decimal | number;
    quantidadeRecebida: Prisma.Decimal | number;
    valorUnitario?: Prisma.Decimal | number | null;
    status?: StatusPedidoItem;
  }>,
): PedidoResumo {
  let totalQuantidadePedida = 0;
  let totalQuantidadeRecebida = 0;
  let itensRecebidosCompletos = 0;
  let somaValorEstimado = 0;
  let possuiValorUnitario = false;

  for (const item of itens) {
    const pedida = decimalToNumber(item.quantidadePedida) ?? 0;
    const recebida = decimalToNumber(item.quantidadeRecebida) ?? 0;
    const valorUnitario = decimalToNumber(item.valorUnitario);

    totalQuantidadePedida += pedida;
    totalQuantidadeRecebida += recebida;

    if (
      item.status === StatusPedidoItem.RECEBIDO ||
      (pedida > 0 && recebida >= pedida)
    ) {
      itensRecebidosCompletos += 1;
    }

    if (valorUnitario !== null) {
      possuiValorUnitario = true;
      somaValorEstimado += pedida * valorUnitario;
    }
  }

  const percentualRecebido =
    totalQuantidadePedida > 0
      ? Math.min(100, Math.round((totalQuantidadeRecebida / totalQuantidadePedida) * 100))
      : 0;

  return {
    totalItens: itens.length,
    itensRecebidosCompletos,
    totalQuantidadePedida: Number(totalQuantidadePedida.toFixed(4)),
    totalQuantidadeRecebida: Number(totalQuantidadeRecebida.toFixed(4)),
    percentualRecebido,
    valorTotalEstimado: possuiValorUnitario
      ? Number(somaValorEstimado.toFixed(2))
      : null,
  };
}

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

export interface GerarPedidoTxParams {
  empresaId: string;
  fornecedorId: string;
  criadoPorId: string;
  observacao?: string | null;
  itensLista: GerarPedidoListaItemInput[];
  itensExtras: GerarPedidoExtraItemInput[];
}

export interface ListaCompraItemTxRecord {
  id: string;
  empresaId: string;
  produtoId: string | null;
  codigoLivre: string | null;
  marcaLivre: string | null;
  descricaoLivre: string | null;
  quantidade: Prisma.Decimal | number;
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

export async function executarGeracaoPedidoTx(
  tx: PedidosTxClient,
  params: GerarPedidoTxParams,
): Promise<string> {
  const uniqueListaInputs: GerarPedidoListaItemInput[] = [];
  const seenListaIds = new Set<string>();
  for (const item of params.itensLista) {
    if (!seenListaIds.has(item.listaItemId)) {
      seenListaIds.add(item.listaItemId);
      uniqueListaInputs.push(item);
    }
  }

  const requestedListaIds = uniqueListaInputs.map((item) => item.listaItemId);
  if (requestedListaIds.length === 0 && params.itensExtras.length === 0) {
    throw new AppError(
      400,
      'Selecione ao menos um item da lista ou informe um item extra para gerar o pedido.',
      'PEDIDO_SEM_ITENS',
    );
  }

  let listaMap = new Map<string, ListaCompraItemTxRecord>();
  if (requestedListaIds.length > 0) {
    const foundListaItems = await tx.listaCompraItem.findMany({
      where: { id: { in: requestedListaIds } },
      include: {
        produto: {
          select: {
            id: true,
            codigoErp: true,
            codigoFabricante: true,
            marca: true,
            descricao: true,
          },
        },
      },
    });

    validateListaItensParaPedido({
      requestedIds: requestedListaIds,
      foundItems: foundListaItems,
      empresaId: params.empresaId,
    });

    listaMap = new Map(foundListaItems.map((item) => [item.id, item]));
  }

  const extraProdutoIds = Array.from(
    new Set(
      params.itensExtras
        .map((item) => item.produtoId)
        .filter((id): id is string => Boolean(id)),
    ),
  );

  const extraProdutosMap = new Map<string, ProdutoTxRecord>();
  if (extraProdutoIds.length > 0) {
    const produtos = await tx.produto.findMany({
      where: { id: { in: extraProdutoIds } },
      select: {
        id: true,
        codigoErp: true,
        codigoFabricante: true,
        marca: true,
        descricao: true,
      },
    });
    for (const prod of produtos) {
      extraProdutosMap.set(prod.id, prod);
    }
    for (const prodId of extraProdutoIds) {
      if (!extraProdutosMap.has(prodId)) {
        throw new AppError(
          404,
          'Produto informado nos itens extras não foi encontrado.',
          'PRODUTO_NOT_FOUND',
        );
      }
    }
  }

  const pedido = await tx.pedido.create({
    data: {
      empresaId: params.empresaId,
      fornecedorId: params.fornecedorId,
      observacao: normalizeOptionalString(params.observacao),
      status: StatusPedido.ABERTO,
      criadoPorId: params.criadoPorId,
    },
    select: { id: true },
  });

  for (const listaInput of uniqueListaInputs) {
    const listaItem = listaMap.get(listaInput.listaItemId)!;
    const quantidadePedida =
      listaInput.quantidadePedida ?? (decimalToNumber(listaItem.quantidade) ?? 1);

    if (!Number.isFinite(quantidadePedida) || quantidadePedida <= 0) {
      throw new AppError(
        400,
        'Quantidade pedida deve ser maior que zero.',
        'QUANTIDADE_INVALIDA',
      );
    }

    const pedidoItem = await tx.pedidoItem.create({
      data: {
        pedidoId: pedido.id,
        produtoId: listaItem.produtoId,
        descricaoSnapshot: buildDescricaoSnapshot({
          produto: listaItem.produto,
          marcaLivre: listaItem.marcaLivre,
          descricaoLivre: listaItem.descricaoLivre,
          codigoLivre: listaItem.codigoLivre,
        }),
        quantidadePedida,
        quantidadeRecebida: 0,
        valorUnitario: listaInput.valorUnitario ?? null,
        status: StatusPedidoItem.PENDENTE,
      },
      select: { id: true },
    });

    const updated = await tx.listaCompraItem.updateMany({
      where: {
        id: listaItem.id,
        empresaId: params.empresaId,
        status: StatusListaCompra.A_COMPRAR,
      },
      data: {
        status: StatusListaCompra.EM_PEDIDO,
        pedidoItemId: pedidoItem.id,
      },
    });

    if (updated.count !== 1) {
      throw new AppError(
        409,
        'Um ou mais itens já foram incluídos em outro pedido simultaneamente. Atualize a lista e tente novamente.',
        'LISTA_ITEM_CONFLITO',
      );
    }
  }

  for (const extra of params.itensExtras) {
    const produto = extra.produtoId ? (extraProdutosMap.get(extra.produtoId) ?? null) : null;
    if (!produto && !normalizeOptionalString(extra.descricao) && !normalizeOptionalString(extra.codigo)) {
      throw new AppError(
        400,
        'Cada item extra deve possuir um produto vinculado ou descrição/código.',
        'ITEM_EXTRA_INVALIDO',
      );
    }

    await tx.pedidoItem.create({
      data: {
        pedidoId: pedido.id,
        produtoId: produto ? produto.id : null,
        descricaoSnapshot: buildDescricaoSnapshot({
          produto,
          marca: extra.marca,
          descricao: extra.descricao,
          codigo: extra.codigo,
        }),
        quantidadePedida: extra.quantidadePedida,
        quantidadeRecebida: 0,
        valorUnitario: extra.valorUnitario ?? null,
        status: StatusPedidoItem.PENDENTE,
      },
      select: { id: true },
    });
  }

  return pedido.id;
}

export async function executarCancelamentoPedidoTx(
  tx: PedidosTxClient,
  params: {
    pedidoId: string;
    empresaId?: string;
    devolverItensParaLista: boolean;
  },
): Promise<{ pedidoId: string; itensDevolvidos: number }> {
  const pedido = await tx.pedido.findFirst({
    where: {
      id: params.pedidoId,
      ...(params.empresaId ? { empresaId: params.empresaId } : {}),
    },
    include: {
      itens: {
        include: {
          listaCompraItens: {
            select: { id: true },
          },
        },
      },
    },
  });

  if (!pedido) {
    throw new AppError(404, 'Pedido não encontrado', 'NOT_FOUND');
  }

  assertPedidoPodeSerCancelado(pedido);

  await tx.pedido.update({
    where: { id: pedido.id },
    data: { status: StatusPedido.CANCELADO },
  });

  await tx.pedidoItem.updateMany({
    where: { pedidoId: pedido.id },
    data: { status: StatusPedidoItem.CANCELADO },
  });

  const linkedListaIds = pedido.itens.flatMap((item) =>
    item.listaCompraItens.map((listaItem) => listaItem.id),
  );

  if (linkedListaIds.length > 0) {
    if (params.devolverItensParaLista) {
      await tx.listaCompraItem.updateMany({
        where: { id: { in: linkedListaIds } },
        data: {
          status: StatusListaCompra.A_COMPRAR,
          pedidoItemId: null,
        },
      });
    } else {
      await tx.listaCompraItem.updateMany({
        where: { id: { in: linkedListaIds } },
        data: {
          status: StatusListaCompra.CANCELADO,
        },
      });
    }
  }

  return {
    pedidoId: pedido.id,
    itensDevolvidos: params.devolverItensParaLista ? linkedListaIds.length : 0,
  };
}
