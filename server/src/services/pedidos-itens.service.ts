import { StatusListaCompra, StatusPedidoItem } from '@prisma/client';
import { decimalToNumber, normalizeOptionalString } from '../lib/documento';
import { AppError } from '../lib/errors';
import { prisma } from '../lib/prisma';
import type { AddPedidoItemBody } from '../schemas/pedidos.schemas';
import { loadSerializedPedidoDetail } from './pedidos-query.service';
import { assertPedidoPermiteEditarItens, buildDescricaoSnapshot } from './pedidos-regras';

export async function adicionarItemAoPedido(
  pedidoId: string,
  empresaId: string | undefined,
  body: AddPedidoItemBody,
) {
  await prisma.$transaction(async (tx) => {
    const pedido = await tx.pedido.findFirst({
      where: { id: pedidoId, ...(empresaId ? { empresaId } : {}) },
      include: { itens: { select: { quantidadeRecebida: true } } },
    });
    if (!pedido) throw new AppError(404, 'Pedido não encontrado.', 'NOT_FOUND');
    assertPedidoPermiteEditarItens(pedido);

    if (body.listaItemId) {
      const listaItem = await tx.listaCompraItem.findUnique({
        where: { id: body.listaItemId },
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
      if (!listaItem || listaItem.empresaId !== pedido.empresaId) {
        throw new AppError(
          404,
          'Item da lista não encontrado para esta empresa.',
          'LISTA_ITEM_NAO_ENCONTRADO',
        );
      }
      if (listaItem.status !== StatusListaCompra.A_COMPRAR) {
        throw new AppError(
          409,
          'Item da lista já está em outro pedido ou cancelado.',
          'LISTA_ITEM_CONFLITO',
        );
      }

      const quantidadePedida = body.quantidadePedida ?? decimalToNumber(listaItem.quantidade);
      if (quantidadePedida === null || !Number.isFinite(quantidadePedida) || quantidadePedida <= 0) {
        throw new AppError(
          400,
          'Informe uma quantidade pedida maior que zero.',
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
          valorUnitario: body.valorUnitario ?? null,
          status: StatusPedidoItem.PENDENTE,
        },
        select: { id: true },
      });

      const updated = await tx.listaCompraItem.updateMany({
        where: {
          id: listaItem.id,
          empresaId: pedido.empresaId,
          status: StatusListaCompra.A_COMPRAR,
        },
        data: { status: StatusListaCompra.EM_PEDIDO, pedidoItemId: pedidoItem.id },
      });
      if (updated.count !== 1) {
        throw new AppError(
          409,
          'Item da lista foi vinculado a outro pedido simultaneamente.',
          'LISTA_ITEM_CONFLITO',
        );
      }
      return;
    }

    if (!body.quantidadePedida || body.quantidadePedida <= 0) {
      throw new AppError(
        400,
        'Informe uma quantidade pedida maior que zero.',
        'QUANTIDADE_INVALIDA',
      );
    }

    const produto = body.produtoId
      ? await tx.produto.findUnique({
          where: { id: body.produtoId },
          select: {
            id: true,
            codigoErp: true,
            codigoFabricante: true,
            marca: true,
            descricao: true,
          },
        })
      : null;

    if (body.produtoId && !produto) {
      throw new AppError(404, 'Produto não encontrado.', 'PRODUTO_NOT_FOUND');
    }
    if (
      !produto &&
      !normalizeOptionalString(body.descricao) &&
      !normalizeOptionalString(body.codigo)
    ) {
      throw new AppError(
        400,
        'Informe um produto, uma descrição ou um código para adicionar ao pedido.',
        'ITEM_EXTRA_INVALIDO',
      );
    }

    await tx.pedidoItem.create({
      data: {
        pedidoId: pedido.id,
        produtoId: produto ? produto.id : null,
        descricaoSnapshot: buildDescricaoSnapshot({
          produto,
          marca: body.marca,
          descricao: body.descricao,
          codigo: body.codigo,
        }),
        quantidadePedida: body.quantidadePedida,
        quantidadeRecebida: 0,
        valorUnitario: body.valorUnitario ?? null,
        status: StatusPedidoItem.PENDENTE,
      },
    });
  });

  return loadSerializedPedidoDetail(pedidoId, empresaId);
}

export async function removerItemDoPedido(
  pedidoId: string,
  itemId: string,
  empresaId: string | undefined,
) {
  await prisma.$transaction(async (tx) => {
    const pedido = await tx.pedido.findFirst({
      where: { id: pedidoId, ...(empresaId ? { empresaId } : {}) },
      include: { itens: { select: { id: true, quantidadeRecebida: true } } },
    });
    if (!pedido) throw new AppError(404, 'Pedido não encontrado.', 'NOT_FOUND');
    assertPedidoPermiteEditarItens(pedido);

    if (!pedido.itens.some((item) => item.id === itemId)) {
      throw new AppError(404, 'Item não encontrado neste pedido.', 'NOT_FOUND');
    }
    if (pedido.itens.length <= 1) {
      throw new AppError(
        400,
        'Não é possível remover o último item do pedido. Cancele o pedido se desejar encerrá-lo.',
        'PEDIDO_ULTIMO_ITEM',
      );
    }

    await tx.listaCompraItem.updateMany({
      where: { pedidoItemId: itemId },
      data: { status: StatusListaCompra.A_COMPRAR, pedidoItemId: null },
    });
    await tx.pedidoItem.delete({ where: { id: itemId } });
  });

  return loadSerializedPedidoDetail(pedidoId, empresaId);
}
