import type { Prisma } from '@prisma/client';
import { decimalToNumber, normalizeOptionalString } from '../lib/documento';
import type { MatchContexto } from './xml-matching.service';

export const produtoResumoSelect = {
  id: true,
  codigoErp: true,
  codigoFabricante: true,
  ean: true,
  marca: true,
  descricao: true,
  unidade: true,
  ativo: true,
} satisfies Prisma.ProdutoSelect;

export type ProdutoResumo = Prisma.ProdutoGetPayload<{ select: typeof produtoResumoSelect }>;

export interface ContextoMatchingCarregado extends MatchContexto {
  produtosPorId: Map<string, ProdutoResumo>;
}

/**
 * Carrega, em 2 consultas, os vínculos do fornecedor e os produtos candidatos
 * (por EAN, código fabricante ou código ERP) para os itens de uma NF-e.
 */
export async function carregarContextoMatching(
  client: Prisma.TransactionClient,
  fornecedorId: string,
  itens: Array<{ cProd: string; cEan: string | null }>,
): Promise<ContextoMatchingCarregado> {
  const codigos = Array.from(new Set(itens.map((i) => i.cProd.trim()).filter(Boolean)));
  const eans = Array.from(
    new Set(itens.map((i) => normalizeOptionalString(i.cEan)).filter((v): v is string => Boolean(v))),
  );

  const vinculosRaw =
    codigos.length > 0
      ? await client.produtoFornecedor.findMany({
          where: { fornecedorId, codigoFornecedor: { in: codigos } },
          select: { produtoId: true, codigoFornecedor: true, fatorConversao: true },
        })
      : [];

  const orConditions: Prisma.ProdutoWhereInput[] = [];
  if (eans.length > 0) orConditions.push({ ean: { in: eans } });
  for (const codigo of codigos) {
    orConditions.push({ codigoFabricante: { equals: codigo, mode: 'insensitive' } });
    orConditions.push({ codigoErp: { equals: codigo, mode: 'insensitive' } });
  }

  const idsVinculados = vinculosRaw.map((v) => v.produtoId);
  if (idsVinculados.length > 0) orConditions.push({ id: { in: idsVinculados } });

  const produtos =
    orConditions.length > 0
      ? await client.produto.findMany({ where: { OR: orConditions }, select: produtoResumoSelect })
      : [];

  return {
    vinculos: vinculosRaw.map((v) => ({
      produtoId: v.produtoId,
      codigoFornecedor: v.codigoFornecedor,
      fatorConversao: decimalToNumber(v.fatorConversao) ?? 1,
    })),
    produtos: produtos.map((p) => ({
      id: p.id,
      ean: p.ean,
      codigoFabricante: p.codigoFabricante,
      codigoErp: p.codigoErp,
      ativo: p.ativo,
    })),
    produtosPorId: new Map(produtos.map((p) => [p.id, p])),
  };
}
