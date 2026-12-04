import { Prisma, StatusListaCompra, StatusPedido, StatusPedidoItem } from '@prisma/client';
import { decimalToNumber } from '../lib/documento';
import { assertEmpresaAtiva } from '../lib/empresa';
import { prisma } from '../lib/prisma';
import { escapeLikePattern } from '../lib/sql-search';
import type { SugestoesReposicaoQuery } from '../schemas/produtos.schemas';
import { serializeProduto } from './produtos.service';

/** Calcula a quantidade sugerida para reposição com mínimo de 1 unidade. */
export function calcularQuantidadeSugeridaReposicao(
  estoqueMinimo: number,
  estoqueErp: number | null,
): number {
  const atual = estoqueErp ?? 0;
  const diff = Number((estoqueMinimo - atual).toFixed(4));
  return Math.max(1, diff);
}

/** Lista produtos ativos abaixo ou no limite do estoque mínimo, com flags de lista e pedido. */
export async function listarSugestoesReposicao(
  empresaId: string,
  query: SugestoesReposicaoQuery,
) {
  await assertEmpresaAtiva(empresaId);

  const { page, pageSize, q } = query;
  const conditions: Prisma.Sql[] = [
    Prisma.sql`p."ativo" = true`,
    Prisma.sql`p."estoqueMinimo" IS NOT NULL`,
    Prisma.sql`p."estoqueMinimo" > 0`,
    Prisma.sql`(p."estoqueErp" IS NULL OR p."estoqueErp" <= p."estoqueMinimo")`,
  ];

  if (q && q.length > 0) {
    const pattern = `%${escapeLikePattern(q)}%`;
    conditions.push(
      Prisma.sql`(
        COALESCE(p."codigoErp", '') ILIKE ${pattern} ESCAPE '\'
        OR COALESCE(p."codigoFabricante", '') ILIKE ${pattern} ESCAPE '\'
        OR COALESCE(p."marca", '') ILIKE ${pattern} ESCAPE '\'
        OR p."descricao" ILIKE ${pattern} ESCAPE '\'
        OR COALESCE(p."aplicacao", '') ILIKE ${pattern} ESCAPE '\'
      )`,
    );
  }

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
          (COALESCE(p."estoqueErp", 0) - p."estoqueMinimo") ASC,
          p."descricao" ASC
        LIMIT ${pageSize} OFFSET ${skip}
      `,
    ),
  ]);

  const total = Number(countRows[0]?.total ?? 0);
  const orderedIds = idRows.map((row) => row.id);
  if (orderedIds.length === 0) {
    return {
      items: [],
      pagination: {
        page,
        pageSize,
        total,
        totalPages: Math.max(1, Math.ceil(total / pageSize)),
      },
    };
  }

  const [produtos, listaRows, pedidoRows] = await prisma.$transaction([
    prisma.produto.findMany({
      where: { id: { in: orderedIds } },
      include: { _count: { select: { fornecedores: true } } },
    }),
    prisma.listaCompraItem.findMany({
      where: {
        empresaId,
        produtoId: { in: orderedIds },
        status: { in: [StatusListaCompra.A_COMPRAR, StatusListaCompra.EM_PEDIDO] },
      },
      select: { produtoId: true, status: true },
    }),
    prisma.pedidoItem.findMany({
      where: {
        produtoId: { in: orderedIds },
        status: { in: [StatusPedidoItem.PENDENTE, StatusPedidoItem.PARCIAL] },
        pedido: {
          empresaId,
          status: { in: [StatusPedido.ABERTO, StatusPedido.PARCIAL] },
        },
      },
      select: { produtoId: true },
    }),
  ]);

  const listaSet = new Set<string>();
  const emPedidoSet = new Set<string>();

  for (const row of listaRows) {
    if (!row.produtoId) continue;
    if (row.status === StatusListaCompra.A_COMPRAR) listaSet.add(row.produtoId);
    if (row.status === StatusListaCompra.EM_PEDIDO) emPedidoSet.add(row.produtoId);
  }
  for (const row of pedidoRows) {
    if (row.produtoId) emPedidoSet.add(row.produtoId);
  }

  const produtoMap = new Map(produtos.map((p) => [p.id, p]));
  const items = orderedIds
    .map((id) => produtoMap.get(id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p))
    .map((p) => {
      const estoqueErp = decimalToNumber(p.estoqueErp);
      const estoqueMinimo = decimalToNumber(p.estoqueMinimo) ?? 0;
      return {
        produto: serializeProduto(p),
        estoqueErp,
        estoqueMinimo,
        quantidadeSugerida: calcularQuantidadeSugeridaReposicao(estoqueMinimo, estoqueErp),
        jaNaLista: listaSet.has(p.id),
        jaEmPedido: emPedidoSet.has(p.id),
      };
    });

  return {
    items,
    pagination: {
      page,
      pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    },
  };
}
