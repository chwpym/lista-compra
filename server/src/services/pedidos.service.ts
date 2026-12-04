import {
  PapelPessoa,
  StatusListaCompra,
  StatusPedido,
  StatusPedidoItem,
} from '@prisma/client';
import { decimalToNumber, normalizeOptionalString } from '../lib/documento';
import { assertEmpresaAtiva } from '../lib/empresa';
import { AppError } from '../lib/errors';
import { prisma } from '../lib/prisma';
import type { CreatePedidoBody } from '../schemas/pedidos.schemas';
import { loadSerializedPedidoDetail } from './pedidos-query.service';
import {
  assertPedidoPermiteEditarItens,
  assertPedidoPodeSerCancelado,
  buildDescricaoSnapshot,
  calcularResumoPedido,
  validateListaItensParaPedido,
} from './pedidos-regras';
import type {
  GerarPedidoExtraItemInput,
  GerarPedidoListaItemInput,
  ListaCompraItemTxRecord,
  PedidosTxClient,
  ProdutoTxRecord,
} from './pedidos-tx.types';

export {
  assertPedidoPermiteEditarItens,
  assertPedidoPodeSerCancelado,
  buildDescricaoSnapshot,
  calcularResumoPedido,
  validateListaItensParaPedido,
};
export type {
  GerarPedidoExtraItemInput,
  GerarPedidoListaItemInput,
  ListaCompraItemTxRecord,
  PedidosTxClient,
  ProdutoTxRecord,
};
export { adicionarItemAoPedido, removerItemDoPedido } from './pedidos-itens.service';

export async function executarGeracaoPedidoTx(
  tx: PedidosTxClient,
  params: {
    empresaId: string;
    fornecedorId: string;
    criadoPorId: string;
    observacao?: string | null;
    itensLista: GerarPedidoListaItemInput[];
    itensExtras: GerarPedidoExtraItemInput[];
  },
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
          select: { id: true, codigoErp: true, codigoFabricante: true, marca: true, descricao: true },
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
      params.itensExtras.map((item) => item.produtoId).filter((id): id is string => Boolean(id)),
    ),
  );
  const extraProdutosMap = new Map<string, ProdutoTxRecord>();
  if (extraProdutoIds.length > 0) {
    const produtos = await tx.produto.findMany({
      where: { id: { in: extraProdutoIds } },
      select: { id: true, codigoErp: true, codigoFabricante: true, marca: true, descricao: true },
    });
    for (const prod of produtos) extraProdutosMap.set(prod.id, prod);
    for (const prodId of extraProdutoIds) {
      if (!extraProdutosMap.has(prodId)) {
        throw new AppError(404, 'Produto informado nos itens extras não foi encontrado.', 'PRODUTO_NOT_FOUND');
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
      listaInput.quantidadePedida ?? decimalToNumber(listaItem.quantidade);

    if (quantidadePedida === null || !Number.isFinite(quantidadePedida) || quantidadePedida <= 0) {
      throw new AppError(400, 'Quantidade pedida deve ser maior que zero.', 'QUANTIDADE_INVALIDA');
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
      where: { id: listaItem.id, empresaId: params.empresaId, status: StatusListaCompra.A_COMPRAR },
      data: { status: StatusListaCompra.EM_PEDIDO, pedidoItemId: pedidoItem.id },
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
      throw new AppError(400, 'Cada item extra deve possuir um produto vinculado ou descrição/código.', 'ITEM_EXTRA_INVALIDO');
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
  params: { pedidoId: string; empresaId?: string; devolverItensParaLista: boolean },
): Promise<{ pedidoId: string; itensDevolvidos: number }> {
  const pedido = await tx.pedido.findFirst({
    where: { id: params.pedidoId, ...(params.empresaId ? { empresaId: params.empresaId } : {}) },
    include: { itens: { include: { listaCompraItens: { select: { id: true } } } } },
  });

  if (!pedido) throw new AppError(404, 'Pedido não encontrado', 'NOT_FOUND');
  assertPedidoPodeSerCancelado(pedido);

  await tx.pedido.update({ where: { id: pedido.id }, data: { status: StatusPedido.CANCELADO } });
  await tx.pedidoItem.updateMany({ where: { pedidoId: pedido.id }, data: { status: StatusPedidoItem.CANCELADO } });

  const linkedListaIds = pedido.itens.flatMap((item) => item.listaCompraItens.map((l) => l.id));
  if (linkedListaIds.length > 0) {
    await tx.listaCompraItem.updateMany({
      where: { id: { in: linkedListaIds } },
      data: params.devolverItensParaLista
        ? { status: StatusListaCompra.A_COMPRAR, pedidoItemId: null }
        : { status: StatusListaCompra.CANCELADO },
    });
  }

  return { pedidoId: pedido.id, itensDevolvidos: params.devolverItensParaLista ? linkedListaIds.length : 0 };
}

export async function criarPedido(empresaId: string, userId: string, body: CreatePedidoBody) {
  await assertEmpresaAtiva(empresaId);

  const fornecedor = await prisma.pessoa.findUnique({
    where: { id: body.fornecedorId },
    select: { id: true, ativo: true, papel: true },
  });
  if (!fornecedor || !fornecedor.ativo) {
    throw new AppError(404, 'Fornecedor não encontrado ou inativo.', 'FORNECEDOR_NOT_FOUND');
  }
  if (fornecedor.papel === PapelPessoa.CLIENTE) {
    throw new AppError(400, 'A pessoa selecionada está cadastrada apenas como Cliente e não pode receber pedidos de compra.', 'FORNECEDOR_PAPEL_INVALIDO');
  }

  const itensListaMap = new Map<string, GerarPedidoListaItemInput>();
  for (const item of body.itensLista) itensListaMap.set(item.listaItemId, item);
  for (const listaItemId of body.listaItemIds) {
    if (!itensListaMap.has(listaItemId)) itensListaMap.set(listaItemId, { listaItemId });
  }

  const itensLista = Array.from(itensListaMap.values());
  if (itensLista.length === 0 && body.itensExtras.length === 0) {
    throw new AppError(400, 'Selecione ao menos um item da lista ou adicione um item extra para gerar o pedido.', 'PEDIDO_SEM_ITENS');
  }

  const createdPedidoId = await prisma.$transaction((tx) =>
    executarGeracaoPedidoTx(tx, {
      empresaId,
      fornecedorId: fornecedor.id,
      criadoPorId: userId,
      observacao: body.observacao,
      itensLista,
      itensExtras: body.itensExtras,
    }),
  );

  return loadSerializedPedidoDetail(createdPedidoId, empresaId);
}

export async function cancelarPedido(
  pedidoId: string,
  empresaId: string | undefined,
  devolverItensParaLista: boolean,
) {
  const result = await prisma.$transaction((tx) =>
    executarCancelamentoPedidoTx(tx, { pedidoId, empresaId, devolverItensParaLista }),
  );
  const pedido = await loadSerializedPedidoDetail(result.pedidoId, empresaId);
  return { pedido, itensDevolvidos: result.itensDevolvidos };
}
