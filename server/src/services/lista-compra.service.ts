import { Prisma, StatusListaCompra } from '@prisma/client';
import { normalizeOptionalString } from '../lib/documento';
import { assertEmpresaAtiva } from '../lib/empresa';
import { AppError } from '../lib/errors';
import { prisma } from '../lib/prisma';
import type {
  CreateListaItemBody,
  ListListaQuery,
  UpdateListaItemBody,
} from '../schemas/lista-compra.schemas';
import {
  listaCompraInclude,
  serializeListaItem,
} from './lista-compra-serializer';

export async function listarItensListaCompra(empresaId: string, query: ListListaQuery) {
  await assertEmpresaAtiva(empresaId);

  const where: Prisma.ListaCompraItemWhereInput = { empresaId };
  if (query.status !== 'TODOS') {
    where.status = query.status as StatusListaCompra;
  }
  if (query.urgente === 'true') where.urgente = true;
  else if (query.urgente === 'false') where.urgente = false;

  if (query.q && query.q.length > 0) {
    const q = query.q;
    where.OR = [
      { descricaoLivre: { contains: q, mode: 'insensitive' } },
      { codigoLivre: { contains: q, mode: 'insensitive' } },
      { marcaLivre: { contains: q, mode: 'insensitive' } },
      { aplicacaoLivre: { contains: q, mode: 'insensitive' } },
      { observacao: { contains: q, mode: 'insensitive' } },
      {
        produto: {
          OR: [
            { codigoErp: { contains: q, mode: 'insensitive' } },
            { codigoFabricante: { contains: q, mode: 'insensitive' } },
            { ean: { contains: q, mode: 'insensitive' } },
            { marca: { contains: q, mode: 'insensitive' } },
            { descricao: { contains: q, mode: 'insensitive' } },
            { aplicacao: { contains: q, mode: 'insensitive' } },
            { fornecedores: { some: { codigoFornecedor: { contains: q, mode: 'insensitive' } } } },
          ],
        },
      },
    ];
  }

  const skip = (query.page - 1) * query.pageSize;
  const [total, items] = await prisma.$transaction([
    prisma.listaCompraItem.count({ where }),
    prisma.listaCompraItem.findMany({
      where,
      include: listaCompraInclude,
      orderBy: [{ urgente: 'desc' }, { createdAt: 'desc' }],
      skip,
      take: query.pageSize,
    }),
  ]);

  return {
    items: items.map(serializeListaItem),
    pagination: {
      page: query.page,
      pageSize: query.pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
    },
  };
}

export async function obterResumoListaCompra(empresaId: string) {
  await assertEmpresaAtiva(empresaId);

  const [aComprar, urgentes, emPedido, concluidos, cancelados, todos] =
    await prisma.$transaction([
      prisma.listaCompraItem.count({ where: { empresaId, status: StatusListaCompra.A_COMPRAR } }),
      prisma.listaCompraItem.count({
        where: { empresaId, status: StatusListaCompra.A_COMPRAR, urgente: true },
      }),
      prisma.listaCompraItem.count({ where: { empresaId, status: StatusListaCompra.EM_PEDIDO } }),
      prisma.listaCompraItem.count({ where: { empresaId, status: StatusListaCompra.CONCLUIDO } }),
      prisma.listaCompraItem.count({ where: { empresaId, status: StatusListaCompra.CANCELADO } }),
      prisma.listaCompraItem.count({ where: { empresaId } }),
    ]);

  return { aComprar, urgentes, emPedido, concluidos, cancelados, todos };
}

export async function criarItemListaCompra(
  empresaId: string,
  userId: string,
  body: CreateListaItemBody,
) {
  await assertEmpresaAtiva(empresaId);

  const produtoId = body.produtoId ?? null;
  const codigoLivre = normalizeOptionalString(body.codigoLivre);
  const marcaLivre = normalizeOptionalString(body.marcaLivre);
  const descricaoLivre = normalizeOptionalString(body.descricaoLivre);
  const aplicacaoLivre = normalizeOptionalString(body.aplicacaoLivre);
  const observacao = normalizeOptionalString(body.observacao);

  if (produtoId) {
    const produto = await prisma.produto.findUnique({
      where: { id: produtoId },
      select: { id: true },
    });
    if (!produto) {
      throw new AppError(404, 'Produto não encontrado.', 'PRODUTO_NOT_FOUND');
    }

    const created = await prisma.listaCompraItem.create({
      data: {
        empresaId,
        produtoId: produto.id,
        quantidade: body.quantidade ?? null,
        urgente: body.urgente,
        observacao,
        status: StatusListaCompra.A_COMPRAR,
        criadoPorId: userId,
      },
      include: listaCompraInclude,
    });
    return serializeListaItem(created);
  }

  if (!descricaoLivre && !codigoLivre) {
    throw new AppError(
      400,
      'Informe ao menos a descrição ou o código da peça avulsa.',
      'ITEM_AVULSO_INCOMPLETO',
    );
  }

  const created = await prisma.$transaction(async (tx) => {
    let novoProdutoId: string | null = null;
    if (body.cadastrarProduto) {
      const novoProduto = await tx.produto.create({
        data: {
          codigoErp: null,
          codigoFabricante: codigoLivre,
          marca: marcaLivre,
          descricao: descricaoLivre ?? codigoLivre!,
          aplicacao: aplicacaoLivre,
          unidade: 'UN',
          ativo: true,
        },
        select: { id: true },
      });
      novoProdutoId = novoProduto.id;
    }

    return tx.listaCompraItem.create({
      data: {
        empresaId,
        produtoId: novoProdutoId,
        codigoLivre: novoProdutoId ? null : codigoLivre,
        marcaLivre: novoProdutoId ? null : marcaLivre,
        descricaoLivre: novoProdutoId ? null : descricaoLivre,
        aplicacaoLivre: novoProdutoId ? null : aplicacaoLivre,
        quantidade: body.quantidade ?? null,
        urgente: body.urgente,
        observacao,
        status: StatusListaCompra.A_COMPRAR,
        criadoPorId: userId,
      },
      include: listaCompraInclude,
    });
  });

  return serializeListaItem(created);
}

export async function atualizarItemListaCompra(
  id: string,
  empresaId: string | undefined,
  body: UpdateListaItemBody,
) {
  const existing = await prisma.listaCompraItem.findFirst({
    where: { id, ...(empresaId ? { empresaId } : {}) },
  });
  if (!existing) throw new AppError(404, 'Item da lista não encontrado.', 'NOT_FOUND');

  if (existing.status !== StatusListaCompra.A_COMPRAR) {
    throw new AppError(
      409,
      'Somente itens com status A_COMPRAR podem ser editados.',
      'LISTA_ITEM_NAO_EDITAVEL',
    );
  }

  const data: Prisma.ListaCompraItemUpdateInput = {};
  if (body.quantidade !== undefined) data.quantidade = body.quantidade;
  if (body.urgente !== undefined) data.urgente = body.urgente;
  if (body.observacao !== undefined) data.observacao = normalizeOptionalString(body.observacao);

  if (existing.produtoId === null) {
    const nextCodigo =
      body.codigoLivre !== undefined
        ? normalizeOptionalString(body.codigoLivre)
        : existing.codigoLivre;
    const nextDescricao =
      body.descricaoLivre !== undefined
        ? normalizeOptionalString(body.descricaoLivre)
        : existing.descricaoLivre;

    if (!nextCodigo && !nextDescricao) {
      throw new AppError(
        400,
        'Item avulso deve manter ao menos a descrição ou o código preenchido.',
        'ITEM_AVULSO_INCOMPLETO',
      );
    }

    if (body.codigoLivre !== undefined) data.codigoLivre = nextCodigo;
    if (body.marcaLivre !== undefined) data.marcaLivre = normalizeOptionalString(body.marcaLivre);
    if (body.descricaoLivre !== undefined) data.descricaoLivre = nextDescricao;
    if (body.aplicacaoLivre !== undefined) {
      data.aplicacaoLivre = normalizeOptionalString(body.aplicacaoLivre);
    }
  }

  const updated = await prisma.listaCompraItem.update({
    where: { id: existing.id },
    data,
    include: listaCompraInclude,
  });
  return serializeListaItem(updated);
}

export async function cancelarItemListaCompra(id: string, empresaId: string | undefined) {
  const existing = await prisma.listaCompraItem.findFirst({
    where: { id, ...(empresaId ? { empresaId } : {}) },
    select: { id: true, status: true },
  });
  if (!existing) throw new AppError(404, 'Item da lista não encontrado.', 'NOT_FOUND');

  if (existing.status === StatusListaCompra.EM_PEDIDO) {
    throw new AppError(
      409,
      'Não é possível cancelar um item que já está vinculado a um pedido. Cancele ou edite o pedido correspondente.',
      'LISTA_ITEM_EM_PEDIDO',
    );
  }
  if (existing.status !== StatusListaCompra.A_COMPRAR) {
    throw new AppError(
      409,
      'Somente itens com status A_COMPRAR podem ser cancelados.',
      'LISTA_ITEM_STATUS_INVALIDO',
    );
  }

  const updated = await prisma.listaCompraItem.update({
    where: { id: existing.id },
    data: { status: StatusListaCompra.CANCELADO },
    include: listaCompraInclude,
  });
  return serializeListaItem(updated);
}
