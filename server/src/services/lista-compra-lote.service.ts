import { StatusListaCompra, type Prisma } from '@prisma/client';
import { normalizeOptionalString } from '../lib/documento';
import { assertEmpresaAtiva } from '../lib/empresa';
import { AppError } from '../lib/errors';
import { prisma } from '../lib/prisma';
import type { CreateListaLoteBody } from '../schemas/lista-compra.schemas';
import { listaCompraInclude, serializeListaItem } from './lista-compra-serializer';

export interface ListaCompraLoteTxClient {
  produto: {
    findMany(args: {
      where: { id: { in: string[] } };
      select: { id: true };
    }): Promise<Array<{ id: string }>>;
  };
  listaCompraItem: {
    create(args: {
      data: {
        empresaId: string;
        produtoId: string;
        quantidade: number | null;
        urgente: boolean;
        observacao: string | null;
        status: StatusListaCompra;
        criadoPorId: string;
      };
      include: typeof listaCompraInclude;
    }): Promise<Prisma.ListaCompraItemGetPayload<{ include: typeof listaCompraInclude }>>;
  };
}

export async function executarCriarItensListaLoteTx(
  tx: ListaCompraLoteTxClient,
  params: {
    empresaId: string;
    userId: string;
    itens: CreateListaLoteBody['itens'];
  },
) {
  const uniqueProdutoIds = Array.from(new Set(params.itens.map((item) => item.produtoId)));
  const foundProdutos = await tx.produto.findMany({
    where: { id: { in: uniqueProdutoIds } },
    select: { id: true },
  });
  const foundSet = new Set(foundProdutos.map((p) => p.id));

  for (const produtoId of uniqueProdutoIds) {
    if (!foundSet.has(produtoId)) {
      throw new AppError(
        404,
        'Um ou mais produtos selecionados não foram encontrados.',
        'PRODUTO_NOT_FOUND',
      );
    }
  }

  const createdItems = [];
  for (const item of params.itens) {
    const created = await tx.listaCompraItem.create({
      data: {
        empresaId: params.empresaId,
        produtoId: item.produtoId,
        quantidade: item.quantidade ?? null,
        urgente: item.urgente,
        observacao: normalizeOptionalString(item.observacao),
        status: StatusListaCompra.A_COMPRAR,
        criadoPorId: params.userId,
      },
      include: listaCompraInclude,
    });
    createdItems.push(serializeListaItem(created));
  }

  return {
    totalAdicionados: createdItems.length,
    items: createdItems,
  };
}

export async function criarItensListaLote(
  empresaId: string,
  userId: string,
  body: CreateListaLoteBody,
) {
  await assertEmpresaAtiva(empresaId);
  return prisma.$transaction((tx) =>
    executarCriarItensListaLoteTx(tx, {
      empresaId,
      userId,
      itens: body.itens,
    }),
  );
}
