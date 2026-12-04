import { Prisma, type Produto } from '@prisma/client';
import {
  decimalToNumber,
  normalizeEan,
  normalizeOptionalString,
} from '../lib/documento';
import { AppError } from '../lib/errors';
import { prisma } from '../lib/prisma';
import { escapeLikePattern } from '../lib/sql-search';
import type { ListProdutosQuery, ProdutoBody } from '../schemas/produtos.schemas';
import { fornecedorResumoSelect, serializeVinculo } from './produto-fornecedores.service';

type ProdutoWithCount = Produto & {
  _count?: {
    fornecedores: number;
  };
};

export function serializeProduto(produto: ProdutoWithCount) {
  return {
    id: produto.id,
    codigoErp: produto.codigoErp,
    codigoFabricante: produto.codigoFabricante,
    ean: produto.ean,
    marca: produto.marca,
    descricao: produto.descricao,
    aplicacao: produto.aplicacao,
    unidade: produto.unidade,
    estoqueErp: decimalToNumber(produto.estoqueErp),
    estoqueMinimo: decimalToNumber(produto.estoqueMinimo),
    precoVendaErp: decimalToNumber(produto.precoVendaErp),
    custoMedioErp: decimalToNumber(produto.custoMedioErp),
    ativo: produto.ativo,
    createdAt: produto.createdAt,
    updatedAt: produto.updatedAt,
    ...(produto._count ? { _count: produto._count } : {}),
  };
}

async function listarProdutosContainsPriorizado(query: ListProdutosQuery, q: string) {
  const { page, pageSize, semCodigoErp, ativo } = query;
  const escaped = escapeLikePattern(q);
  const containsPattern = `%${escaped}%`;
  const prefixPattern = `${escaped}%`;

  const conditions: Prisma.Sql[] = [
    Prisma.sql`(
      COALESCE(p."codigoErp", '') ILIKE ${containsPattern} ESCAPE '\'
      OR COALESCE(p."codigoFabricante", '') ILIKE ${containsPattern} ESCAPE '\'
      OR COALESCE(p."ean", '') ILIKE ${containsPattern} ESCAPE '\'
      OR COALESCE(p."marca", '') ILIKE ${containsPattern} ESCAPE '\'
      OR p."descricao" ILIKE ${containsPattern} ESCAPE '\'
      OR COALESCE(p."aplicacao", '') ILIKE ${containsPattern} ESCAPE '\'
      OR EXISTS (
        SELECT 1 FROM "produtos_fornecedores" pf
        WHERE pf."produtoId" = p."id"
          AND pf."codigoFornecedor" ILIKE ${containsPattern} ESCAPE '\'
      )
    )`,
  ];

  if (ativo === 'true') conditions.push(Prisma.sql`p."ativo" = true`);
  else if (ativo === 'false') conditions.push(Prisma.sql`p."ativo" = false`);
  if (semCodigoErp === 'true') conditions.push(Prisma.sql`p."codigoErp" IS NULL`);

  const whereSql = Prisma.join(conditions, ' AND ');
  const skip = (page - 1) * pageSize;

  const [countRows, idRows] = await prisma.$transaction([
    prisma.$queryRaw<Array<{ total: number }>>(
      Prisma.sql`SELECT COUNT(*)::int AS total FROM "produtos" p WHERE ${whereSql}`,
    ),
    prisma.$queryRaw<Array<{ id: string }>>(
      Prisma.sql`
        SELECT p."id"
        FROM "produtos" p
        WHERE ${whereSql}
        ORDER BY
          p."ativo" DESC,
          CASE
            WHEN p."descricao" ILIKE ${prefixPattern} ESCAPE '\'
              OR COALESCE(p."codigoErp", '') ILIKE ${prefixPattern} ESCAPE '\'
            THEN 0
            ELSE 1
          END ASC,
          p."descricao" ASC,
          p."codigoErp" ASC
        LIMIT ${pageSize} OFFSET ${skip}
      `,
    ),
  ]);

  const total = Number(countRows[0]?.total ?? 0);
  const orderedIds = idRows.map((row) => row.id);
  let orderedItems: ProdutoWithCount[] = [];

  if (orderedIds.length > 0) {
    const found = await prisma.produto.findMany({
      where: { id: { in: orderedIds } },
      include: { _count: { select: { fornecedores: true } } },
    });
    const byId = new Map(found.map((item) => [item.id, item]));
    orderedItems = orderedIds
      .map((id) => byId.get(id))
      .filter((item): item is NonNullable<typeof item> => Boolean(item));
  }

  return {
    items: orderedItems.map(serializeProduto),
    pagination: {
      page,
      pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    },
  };
}

export async function listarProdutos(query: ListProdutosQuery) {
  const { page, pageSize, q, modoBusca, semCodigoErp, ativo } = query;

  if (q && q.length > 0 && modoBusca === 'contains') {
    return listarProdutosContainsPriorizado(query, q);
  }

  const where: Prisma.ProdutoWhereInput = {};
  if (ativo === 'true') where.ativo = true;
  else if (ativo === 'false') where.ativo = false;

  if (semCodigoErp === 'true') where.codigoErp = null;

  if (q && q.length > 0 && modoBusca === 'startsWith') {
    where.OR = [
      { descricao: { startsWith: q, mode: 'insensitive' } },
      { codigoErp: { startsWith: q, mode: 'insensitive' } },
      { codigoFabricante: { startsWith: q, mode: 'insensitive' } },
      { ean: { startsWith: q, mode: 'insensitive' } },
      { marca: { startsWith: q, mode: 'insensitive' } },
      { fornecedores: { some: { codigoFornecedor: { startsWith: q, mode: 'insensitive' } } } },
    ];
  }

  const skip = (page - 1) * pageSize;

  const [total, items] = await prisma.$transaction([
    prisma.produto.count({ where }),
    prisma.produto.findMany({
      where,
      include: { _count: { select: { fornecedores: true } } },
      orderBy: [{ ativo: 'desc' }, { descricao: 'asc' }, { codigoErp: 'asc' }],
      skip,
      take: pageSize,
    }),
  ]);

  return {
    items: items.map(serializeProduto),
    pagination: {
      page,
      pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    },
  };
}

export async function obterProdutoDetalhe(id: string) {
  const produto = await prisma.produto.findUnique({
    where: { id },
    include: {
      fornecedores: {
        include: { fornecedor: { select: fornecedorResumoSelect } },
        orderBy: [
          { dataUltimaCompra: { sort: 'desc', nulls: 'last' } },
          { fornecedor: { razaoSocial: 'asc' } },
        ],
      },
    },
  });

  if (!produto) throw new AppError(404, 'Produto não encontrado', 'NOT_FOUND');

  const { fornecedores, ...produtoData } = produto;
  return {
    ...serializeProduto(produtoData),
    fornecedores: fornecedores.map(serializeVinculo),
  };
}

export async function criarProduto(body: ProdutoBody) {
  const codigoErp = normalizeOptionalString(body.codigoErp);

  if (codigoErp) {
    const existing = await prisma.produto.findUnique({
      where: { codigoErp },
      select: { id: true },
    });
    if (existing) {
      throw new AppError(
        409,
        'Já existe um produto cadastrado com este Código ERP',
        'CODIGO_ERP_DUPLICADO',
      );
    }
  }

  const produto = await prisma.produto.create({
    data: {
      codigoErp,
      codigoFabricante: normalizeOptionalString(body.codigoFabricante),
      ean: normalizeEan(body.ean),
      marca: normalizeOptionalString(body.marca),
      descricao: body.descricao,
      aplicacao: normalizeOptionalString(body.aplicacao),
      unidade: body.unidade,
      estoqueMinimo: body.estoqueMinimo ?? null,
      ativo: body.ativo ?? true,
    },
    include: { _count: { select: { fornecedores: true } } },
  });

  return serializeProduto(produto);
}

export async function atualizarProduto(id: string, body: ProdutoBody) {
  const codigoErp = normalizeOptionalString(body.codigoErp);

  const current = await prisma.produto.findUnique({
    where: { id },
    select: { id: true },
  });
  if (!current) throw new AppError(404, 'Produto não encontrado', 'NOT_FOUND');

  if (codigoErp) {
    const conflict = await prisma.produto.findFirst({
      where: { codigoErp, NOT: { id } },
      select: { id: true },
    });
    if (conflict) {
      throw new AppError(
        409,
        'Já existe outro produto cadastrado com este Código ERP',
        'CODIGO_ERP_DUPLICADO',
      );
    }
  }

  const produto = await prisma.produto.update({
    where: { id },
    data: {
      codigoErp,
      codigoFabricante: normalizeOptionalString(body.codigoFabricante),
      ean: normalizeEan(body.ean),
      marca: normalizeOptionalString(body.marca),
      descricao: body.descricao,
      aplicacao: normalizeOptionalString(body.aplicacao),
      unidade: body.unidade,
      ...(body.estoqueMinimo !== undefined ? { estoqueMinimo: body.estoqueMinimo } : {}),
      ...(body.ativo !== undefined ? { ativo: body.ativo } : {}),
    },
    include: { _count: { select: { fornecedores: true } } },
  });

  return serializeProduto(produto);
}

export async function alterarStatusProduto(id: string, ativo: boolean) {
  const existing = await prisma.produto.findUnique({
    where: { id },
    select: { id: true },
  });
  if (!existing) throw new AppError(404, 'Produto não encontrado', 'NOT_FOUND');

  const produto = await prisma.produto.update({
    where: { id },
    data: { ativo },
    include: { _count: { select: { fornecedores: true } } },
  });

  return serializeProduto(produto);
}
