import { normalizeEan, normalizeOptionalString } from '../lib/documento';
import { AppError } from '../lib/errors';
import {
  parseDecimalBr,
  type ParsedProdutoImportacao,
  type ParseProdutosResult,
} from './importador-erp-txt-dinamico';
import { decodeCsvBuffer } from './importador-pessoas-csv-parser';

export const MODELO_PRODUTOS_CSV = [
  'codigo_erp;codigo_fabricante;ean;marca;descricao;aplicacao;unidade;estoque_erp;estoque_minimo;preco_venda_erp;custo_medio_erp',
  '1001;FAB-001;7891234567890;MARCA EXEMPLO;FILTRO DE OLEO MOTOR;LINHA LEVE 1.0 A 1.6;UN;12,000;3,000;45,90;24,50',
  '1002;FAB-002;SEM GTIN;MARCA B;PASTILHA DE FREIO DIANTEIRA;SEDAN E HATCH 2018-2024;JG;5,000;2,000;160,00;95,40',
].join('\r\n');

const HEADER_ALIASES: Record<string, keyof ParsedProdutoImportacao> = {
  codigo_erp: 'codigoErp',
  codigo_fabricante: 'codigoFabricante',
  ean: 'ean',
  codigo_barras: 'ean',
  codigo_de_barras: 'ean',
  codigo_de_barra: 'ean',
  marca: 'marca',
  descricao: 'descricao',
  aplicacao: 'aplicacao',
  unidade: 'unidade',
  estoque_erp: 'estoqueErp',
  estoque_minimo: 'estoqueMinimo',
  preco_venda_erp: 'precoVendaErp',
  custo_medio_erp: 'custoMedioErp',
};

function normalizeHeaderName(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\s-]+/g, '_');
}

function detectDelimiter(headerLine: string): ';' | ',' | null {
  let semicolons = 0;
  let commas = 0;
  let inQuotes = false;

  for (let i = 0; i < headerLine.length; i += 1) {
    const ch = headerLine[i];
    if (ch === '"') inQuotes = !inQuotes;
    else if (!inQuotes && ch === ';') semicolons += 1;
    else if (!inQuotes && ch === ',') commas += 1;
  }

  if (semicolons === 0 && commas === 0) return null;
  return semicolons >= commas ? ';' : ',';
}

function parseCsvLine(line: string, delimiter: ';' | ','): string[] {
  const fields: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      fields.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  fields.push(current.trim());
  return fields;
}

/** Converte decimal aceitando padrão BR (1.250,50) e padrão internacional simples (1250.50). */
function parseDecimalCsv(raw: string | null): number | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  if (trimmed.includes(',')) {
    return parseDecimalBr(trimmed);
  }

  // Sem vírgula: se houver apenas um ponto com 1 a 4 casas decimais, interpreta como decimal
  if (/^-?\d+\.\d{1,4}$/.test(trimmed)) {
    const parsed = Number(trimmed);
    return Number.isFinite(parsed) ? parsed : null;
  }

  return parseDecimalBr(trimmed);
}

/** Detecta se o conteúdo (ou nome de arquivo) corresponde ao formato CSV de produtos. */
export function isCsvProdutosInput(text: string, filename?: string): boolean {
  if (filename && filename.trim().toLowerCase().endsWith('.csv')) {
    return true;
  }

  const firstLine = text
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .find((line) => line.trim().length > 0);
  if (!firstLine) return false;

  const delimiter = detectDelimiter(firstLine);
  if (!delimiter) return false;

  const normalizedHeaders = new Set(
    parseCsvLine(firstLine, delimiter).map((h) => HEADER_ALIASES[normalizeHeaderName(h)]),
  );

  return normalizedHeaders.has('codigoErp') && normalizedHeaders.has('descricao');
}

/** Faz parse e normalização do CSV genérico de produtos, deduplicando por codigoErp. */
export function parseProdutosCsvContent(input: Buffer | Uint8Array | string): ParseProdutosResult {
  const text = typeof input === 'string' ? input.replace(/^\uFEFF/, '') : decodeCsvBuffer(input);
  const rawLines = text.split(/\r?\n/);
  if (rawLines.length > 0 && rawLines[rawLines.length - 1] === '') {
    rawLines.pop();
  }

  const nonEmptyLines = rawLines.filter((line) => line.trim().length > 0);
  if (nonEmptyLines.length === 0) {
    throw new AppError(400, 'O arquivo CSV não possui cabeçalho ou linhas de dados.', 'CSV_VAZIO');
  }

  const headerLine = nonEmptyLines[0];
  const delimiter = detectDelimiter(headerLine) ?? ';';
  const headers = parseCsvLine(headerLine, delimiter).map(normalizeHeaderName);

  const colIndex = new Map<keyof ParsedProdutoImportacao, number>();
  headers.forEach((header, idx) => {
    const mapped = HEADER_ALIASES[header];
    if (mapped && !colIndex.has(mapped)) {
      colIndex.set(mapped, idx);
    }
  });

  if (!colIndex.has('codigoErp') || !colIndex.has('descricao')) {
    throw new AppError(
      400,
      'Cabeçalho CSV inválido: as colunas obrigatórias "codigo_erp" e "descricao" não foram encontradas.',
      'CSV_CABECALHO_INVALIDO',
    );
  }

  const getCol = (cols: string[], field: keyof ParsedProdutoImportacao): string | null => {
    const idx = colIndex.get(field);
    return idx === undefined ? null : normalizeOptionalString(cols[idx]);
  };

  const deduped = new Map<string, ParsedProdutoImportacao>();
  let ignorados = 0;

  for (const line of nonEmptyLines.slice(1)) {
    const cols = parseCsvLine(line, delimiter);
    const codigoErp = getCol(cols, 'codigoErp');
    const descricao = getCol(cols, 'descricao');

    if (!codigoErp || !descricao) {
      ignorados += 1;
      continue;
    }

    const rawUnidade = getCol(cols, 'unidade');

    deduped.set(codigoErp, {
      codigoErp,
      codigoFabricante: getCol(cols, 'codigoFabricante'),
      ean: normalizeEan(getCol(cols, 'ean')),
      marca: getCol(cols, 'marca'),
      descricao,
      aplicacao: getCol(cols, 'aplicacao'),
      unidade: rawUnidade ? rawUnidade.toUpperCase() : null,
      estoqueErp: parseDecimalCsv(getCol(cols, 'estoqueErp')),
      estoqueMinimo: parseDecimalCsv(getCol(cols, 'estoqueMinimo')),
      precoVendaErp: parseDecimalCsv(getCol(cols, 'precoVendaErp')),
      custoMedioErp: parseDecimalCsv(getCol(cols, 'custoMedioErp')),
    });
  }

  const produtos = Array.from(deduped.values());

  return {
    formatoDetectado: 'CSV',
    totalLinhasLidas: rawLines.length,
    totalValidos: produtos.length,
    ignorados,
    produtos,
  };
}
