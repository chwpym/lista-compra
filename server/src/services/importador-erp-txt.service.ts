import { randomUUID } from 'node:crypto';
import { performance } from 'node:perf_hooks';
import { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma';
import {
  decodeWindows1252,
  detectDynamicHeaderLine,
  parseDecimalBr,
  parseTxtDinamicoContent,
  type FormatoImportacaoProdutos,
  type ParsedProdutoImportacao,
  type ParseProdutosResult,
} from './importador-erp-txt-dinamico';
import { decodeCsvBuffer } from './importador-pessoas-csv-parser';
import { isCsvProdutosInput, parseProdutosCsvContent } from './importador-produtos-csv';

export {
  decodeWindows1252,
  parseDecimalBr,
  type FormatoImportacaoProdutos,
  type ParsedProdutoImportacao,
  type ParseProdutosResult,
};

export interface ImportacaoErpResumo {
  formatoDetectado: FormatoImportacaoProdutos;
  totalLinhasLidas: number;
  totalValidos: number;
  criados: number;
  atualizados: number;
  ignorados: number;
  duracaoMs: number;
}

const PRODUCT_LINE_REGEX = /^\d{4}\s+/;
const BATCH_SIZE = 500;

/**
 * Faz o parse colunar fixo do relatório de estoque TXT simplificado,
 * ignorando cabeçalhos, linhas em branco e rodapés, e deduplicando por codigoErp.
 */
export function parseTxtSimplificadoContent(
  input: Buffer | Uint8Array | string,
): ParseProdutosResult {
  const text = typeof input === 'string' ? input : decodeWindows1252(input);
  const rawLines = text.split(/\r?\n/);
  if (rawLines.length > 0 && rawLines[rawLines.length - 1] === '') {
    rawLines.pop();
  }

  const totalLinhasLidas = rawLines.length;
  const deduped = new Map<string, ParsedProdutoImportacao>();
  let ignorados = 0;

  for (const line of rawLines) {
    if (!PRODUCT_LINE_REGEX.test(line)) {
      continue;
    }

    const codigoErp = line.slice(5, 36).trim();
    const marca = line.slice(36, 42).trim() || null;
    const descricao = line.slice(42, 68).trim();
    const rawUnidade = line.slice(68, 71).trim().toUpperCase();
    const estoqueErp = parseDecimalBr(line.slice(71, 83));
    const precoVendaErp = parseDecimalBr(line.slice(107, 120));
    const custoMedioErp = parseDecimalBr(line.slice(120, 133));

    if (!codigoErp || !descricao) {
      ignorados += 1;
      continue;
    }

    deduped.set(codigoErp, {
      codigoErp,
      codigoFabricante: null,
      ean: null,
      marca,
      descricao,
      aplicacao: null,
      unidade: rawUnidade || null,
      estoqueErp,
      estoqueMinimo: null,
      precoVendaErp,
      custoMedioErp,
    });
  }

  const produtos = Array.from(deduped.values());

  return {
    formatoDetectado: 'TXT_SIMPLIFICADO',
    totalLinhasLidas,
    totalValidos: produtos.length,
    ignorados,
    produtos,
  };
}

/**
 * Detecta automaticamente o formato do arquivo de produtos (CSV, TXT Dinâmico por Cabeçalho
 * ou TXT Simplificado) e executa o parser correspondente.
 */
export function parseErpTxtContent(
  input: Buffer | Uint8Array | string,
  filename?: string,
): ParseProdutosResult {
  if (filename && filename.trim().toLowerCase().endsWith('.csv')) {
    return parseProdutosCsvContent(input);
  }

  const csvCandidateText = typeof input === 'string' ? input : decodeCsvBuffer(input);
  if (isCsvProdutosInput(csvCandidateText, filename)) {
    return parseProdutosCsvContent(csvCandidateText);
  }

  const txtText = typeof input === 'string' ? input : decodeWindows1252(input);
  const rawLines = txtText.split(/\r?\n/);
  const dynamicHeader = detectDynamicHeaderLine(rawLines);
  if (dynamicHeader) {
    return parseTxtDinamicoContent(txtText, dynamicHeader);
  }

  return parseTxtSimplificadoContent(txtText);
}

function toSqlNumeric(value: number | null): string | null {
  return value !== null ? value.toFixed(4) : null;
}

/**
 * Importa produtos em lote (TXT Dinâmico, TXT Simplificado ou CSV) usando bulk upsert
 * em lotes de 500 registros, preservando campos ausentes no arquivo via COALESCE.
 */
export async function importarProdutosErpTxt(
  buffer: Buffer,
  filename?: string,
): Promise<ImportacaoErpResumo> {
  const startedAt = performance.now();
  const parsed = parseErpTxtContent(buffer, filename);

  let criados = 0;
  let atualizados = 0;

  for (let offset = 0; offset < parsed.produtos.length; offset += BATCH_SIZE) {
    const batch = parsed.produtos.slice(offset, offset + BATCH_SIZE);
    const valuesSql = Prisma.join(
      batch.map((item) => {
        const id = randomUUID();
        return Prisma.sql`(
          ${id}::uuid,
          ${item.codigoErp}::text,
          ${item.codigoFabricante}::text,
          ${item.ean}::text,
          ${item.marca}::text,
          ${item.descricao}::text,
          ${item.aplicacao}::text,
          ${item.unidade}::text,
          ${toSqlNumeric(item.estoqueErp)}::numeric(14,4),
          ${toSqlNumeric(item.estoqueMinimo)}::numeric(14,4),
          ${toSqlNumeric(item.precoVendaErp)}::numeric(14,4),
          ${toSqlNumeric(item.custoMedioErp)}::numeric(14,4)
        )`;
      }),
    );

    const [counts] = await prisma.$queryRaw<Array<{ criados: number; atualizados: number }>>(
      Prisma.sql`
        WITH incoming (
          "id",
          "codigoErp",
          "codigoFabricante",
          "ean",
          "marca",
          "descricao",
          "aplicacao",
          "unidade",
          "estoqueErp",
          "estoqueMinimo",
          "precoVendaErp",
          "custoMedioErp"
        ) AS (
          VALUES ${valuesSql}
        ),
        updated AS (
          UPDATE "produtos" AS p
          SET
            "codigoFabricante" = COALESCE(inc."codigoFabricante", p."codigoFabricante"),
            "ean" = COALESCE(inc."ean", p."ean"),
            "marca" = inc."marca",
            "descricao" = inc."descricao",
            "aplicacao" = COALESCE(inc."aplicacao", p."aplicacao"),
            "unidade" = COALESCE(inc."unidade", p."unidade"),
            "estoqueErp" = inc."estoqueErp",
            "estoqueMinimo" = COALESCE(inc."estoqueMinimo", p."estoqueMinimo"),
            "precoVendaErp" = inc."precoVendaErp",
            "custoMedioErp" = inc."custoMedioErp",
            "updatedAt" = NOW()
          FROM incoming AS inc
          WHERE p."codigoErp" = inc."codigoErp"
          RETURNING p."codigoErp"
        ),
        inserted AS (
          INSERT INTO "produtos" (
            "id",
            "codigoErp",
            "codigoFabricante",
            "ean",
            "marca",
            "descricao",
            "aplicacao",
            "unidade",
            "estoqueErp",
            "estoqueMinimo",
            "precoVendaErp",
            "custoMedioErp",
            "ativo",
            "createdAt",
            "updatedAt"
          )
          SELECT
            inc."id",
            inc."codigoErp",
            inc."codigoFabricante",
            inc."ean",
            inc."marca",
            inc."descricao",
            inc."aplicacao",
            COALESCE(inc."unidade", 'UN'),
            inc."estoqueErp",
            inc."estoqueMinimo",
            inc."precoVendaErp",
            inc."custoMedioErp",
            true,
            NOW(),
            NOW()
          FROM incoming AS inc
          WHERE NOT EXISTS (
            SELECT 1 FROM updated AS u WHERE u."codigoErp" = inc."codigoErp"
          )
          ON CONFLICT ("codigoErp") DO UPDATE SET
            "codigoFabricante" = COALESCE(EXCLUDED."codigoFabricante", "produtos"."codigoFabricante"),
            "ean" = COALESCE(EXCLUDED."ean", "produtos"."ean"),
            "marca" = EXCLUDED."marca",
            "descricao" = EXCLUDED."descricao",
            "aplicacao" = COALESCE(EXCLUDED."aplicacao", "produtos"."aplicacao"),
            "unidade" = COALESCE(EXCLUDED."unidade", "produtos"."unidade"),
            "estoqueErp" = EXCLUDED."estoqueErp",
            "estoqueMinimo" = COALESCE(EXCLUDED."estoqueMinimo", "produtos"."estoqueMinimo"),
            "precoVendaErp" = EXCLUDED."precoVendaErp",
            "custoMedioErp" = EXCLUDED."custoMedioErp",
            "updatedAt" = NOW()
          RETURNING (xmax = 0) AS inserted_row
        )
        SELECT
          COALESCE((SELECT COUNT(*) FROM inserted WHERE inserted_row), 0)::int AS criados,
          (
            COALESCE((SELECT COUNT(*) FROM updated), 0)
            + COALESCE((SELECT COUNT(*) FROM inserted WHERE NOT inserted_row), 0)
          )::int AS atualizados
      `,
    );

    if (counts) {
      criados += Number(counts.criados);
      atualizados += Number(counts.atualizados);
    }
  }

  return {
    formatoDetectado: parsed.formatoDetectado,
    totalLinhasLidas: parsed.totalLinhasLidas,
    totalValidos: parsed.totalValidos,
    criados,
    atualizados,
    ignorados: parsed.ignorados,
    duracaoMs: Math.round(performance.now() - startedAt),
  };
}
