import { randomUUID } from 'node:crypto';
import { performance } from 'node:perf_hooks';
import { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma';

export interface ParsedErpProduto {
  emp: string;
  codigoErp: string;
  marca: string | null;
  descricao: string;
  unidade: string;
  estoqueErp: number | null;
  precoVendaErp: number | null;
  custoMedioErp: number | null;
}

export interface ParseErpTxtResult {
  totalLinhasLidas: number;
  totalValidos: number;
  ignorados: number;
  produtos: ParsedErpProduto[];
}

export interface ImportacaoErpResumo {
  totalLinhasLidas: number;
  totalValidos: number;
  criados: number;
  atualizados: number;
  ignorados: number;
  duracaoMs: number;
}

const PRODUCT_LINE_REGEX = /^\d{4}\s+/;
const BATCH_SIZE = 500;
const windows1252Decoder = new TextDecoder('windows-1252');

/** Decodifica o conteúdo bruto do relatório de estoque TXT do ERP (Windows-1252 / Latin-1). */
export function decodeWindows1252(buffer: Buffer | Uint8Array): string {
  return windows1252Decoder.decode(buffer);
}

/** Converte número formatado no padrão brasileiro (ex.: "1.250,50", "920,00", "-2,000"). */
export function parseDecimalBr(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  let normalized = trimmed;
  let negative = false;
  if (normalized.endsWith('-')) {
    negative = true;
    normalized = normalized.slice(0, -1).trim();
  } else if (normalized.startsWith('-')) {
    negative = true;
    normalized = normalized.slice(1).trim();
  }

  normalized = normalized.replace(/\./g, '').replace(',', '.');
  if (!/^\d+(\.\d+)?$/.test(normalized)) {
    return null;
  }

  const parsed = Number(normalized);
  if (!Number.isFinite(parsed)) return null;
  return negative ? -parsed : parsed;
}

/**
 * Faz o parse colunar fixo do relatório de estoque TXT de ERP externo,
 * ignorando cabeçalhos, linhas em branco e rodapés, e deduplicando por codigoErp.
 */
export function parseErpTxtContent(input: Buffer | Uint8Array | string): ParseErpTxtResult {
  const text = typeof input === 'string' ? input : decodeWindows1252(input);
  const rawLines = text.split(/\r?\n/);
  if (rawLines.length > 0 && rawLines[rawLines.length - 1] === '') {
    rawLines.pop();
  }

  const totalLinhasLidas = rawLines.length;
  const deduped = new Map<string, ParsedErpProduto>();
  let ignorados = 0;

  for (const line of rawLines) {
    if (!PRODUCT_LINE_REGEX.test(line)) {
      continue;
    }

    const emp = line.slice(0, 4).trim();
    const codigoErp = line.slice(5, 36).trim();
    const marca = line.slice(36, 42).trim() || null;
    const descricao = line.slice(42, 68).trim();
    const unidade = line.slice(68, 71).trim().toUpperCase() || 'UN';
    const estoqueErp = parseDecimalBr(line.slice(71, 83));
    const precoVendaErp = parseDecimalBr(line.slice(107, 120));
    const custoMedioErp = parseDecimalBr(line.slice(120, 133));

    if (!codigoErp || !descricao) {
      ignorados += 1;
      continue;
    }

    deduped.set(codigoErp, {
      emp,
      codigoErp,
      marca,
      descricao,
      unidade,
      estoqueErp,
      precoVendaErp,
      custoMedioErp,
    });
  }

  const produtos = Array.from(deduped.values());

  return {
    totalLinhasLidas,
    totalValidos: produtos.length,
    ignorados,
    produtos,
  };
}

function toSqlNumeric(value: number | null): string | null {
  return value !== null ? value.toFixed(4) : null;
}

/** Importa produtos do relatório TXT do ERP usando bulk upsert em lotes de 500 registros. */
export async function importarProdutosErpTxt(buffer: Buffer): Promise<ImportacaoErpResumo> {
  const startedAt = performance.now();
  const parsed = parseErpTxtContent(buffer);

  let criados = 0;
  let atualizados = 0;

  for (let offset = 0; offset < parsed.produtos.length; offset += BATCH_SIZE) {
    const batch = parsed.produtos.slice(offset, offset + BATCH_SIZE);
    const valuesSql = Prisma.join(
      batch.map((item) => {
        const id = randomUUID();
        return Prisma.sql`(
          ${id}::uuid,
          ${item.codigoErp},
          ${item.marca},
          ${item.descricao},
          ${item.unidade},
          ${toSqlNumeric(item.estoqueErp)}::numeric(14,4),
          ${toSqlNumeric(item.precoVendaErp)}::numeric(14,4),
          ${toSqlNumeric(item.custoMedioErp)}::numeric(14,4),
          true,
          NOW(),
          NOW()
        )`;
      }),
    );

    const [counts] = await prisma.$queryRaw<Array<{ criados: number; atualizados: number }>>(
      Prisma.sql`
        WITH upserted AS (
          INSERT INTO "produtos" (
            "id",
            "codigoErp",
            "marca",
            "descricao",
            "unidade",
            "estoqueErp",
            "precoVendaErp",
            "custoMedioErp",
            "ativo",
            "createdAt",
            "updatedAt"
          )
          VALUES ${valuesSql}
          ON CONFLICT ("codigoErp") DO UPDATE SET
            "marca" = EXCLUDED."marca",
            "descricao" = EXCLUDED."descricao",
            "unidade" = EXCLUDED."unidade",
            "estoqueErp" = EXCLUDED."estoqueErp",
            "precoVendaErp" = EXCLUDED."precoVendaErp",
            "custoMedioErp" = EXCLUDED."custoMedioErp",
            "updatedAt" = NOW()
          RETURNING (xmax = 0) AS inserted
        )
        SELECT
          COALESCE(COUNT(*) FILTER (WHERE inserted), 0)::int AS criados,
          COALESCE(COUNT(*) FILTER (WHERE NOT inserted), 0)::int AS atualizados
        FROM upserted
      `,
    );

    if (counts) {
      criados += Number(counts.criados);
      atualizados += Number(counts.atualizados);
    }
  }

  return {
    totalLinhasLidas: parsed.totalLinhasLidas,
    totalValidos: parsed.totalValidos,
    criados,
    atualizados,
    ignorados: parsed.ignorados,
    duracaoMs: Math.round(performance.now() - startedAt),
  };
}
