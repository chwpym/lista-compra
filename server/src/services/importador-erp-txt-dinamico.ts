import { normalizeEan, normalizeOptionalString } from '../lib/documento';

export type FormatoImportacaoProdutos = 'TXT_DINAMICO' | 'TXT_SIMPLIFICADO' | 'CSV';

export interface ParsedProdutoImportacao {
  codigoErp: string;
  codigoFabricante: string | null;
  ean: string | null;
  marca: string | null;
  descricao: string;
  aplicacao: string | null;
  unidade: string | null;
  estoqueErp: number | null;
  estoqueMinimo: number | null;
  precoVendaErp: number | null;
  custoMedioErp: number | null;
}

export interface ParseProdutosResult {
  formatoDetectado: FormatoImportacaoProdutos;
  totalLinhasLidas: number;
  totalValidos: number;
  ignorados: number;
  produtos: ParsedProdutoImportacao[];
}

type DynamicFieldKey =
  | 'codigoErp'
  | 'codigoFabricante'
  | 'ean'
  | 'marca'
  | 'descricao'
  | 'aplicacao'
  | 'unidade'
  | 'estoqueErp'
  | 'estoqueMinimo'
  | 'precoVendaErp'
  | 'custoMedioErp'
  | '_ignore';

interface ColumnSpec {
  field: DynamicFieldKey;
  start: number;
  end: number | undefined;
}

export interface DynamicHeaderMatch {
  headerIndex: number;
  columns: ColumnSpec[];
}

interface LabelPattern {
  label: string;
  field: DynamicFieldKey;
}

const windows1252Decoder = new TextDecoder('windows-1252');

/** Decodifica o conteúdo bruto do relatório TXT do ERP (Windows-1252 / Latin-1). */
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

function normalizeForHeaderMatch(line: string): string {
  return line
    .normalize('NFC')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

const HEADER_LABELS_BY_FIELD: Record<DynamicFieldKey, readonly string[]> = {
  descricao: ['descricao do produto', 'descricao produto', 'descricao'],
  codigoFabricante: ['codigo fabricante', 'cod. fabricante', 'cod fabricante', 'codigo fab', 'cod. fab', 'cod fab'],
  ean: [
    'codigo de barras', 'codigo de barra', 'cod. de barras', 'cod. de barra',
    'cod de barras', 'cod de barra', 'codigo barras', 'codigo barra',
    'cod. barras', 'cod barras', 'cod barra', 'gtin', 'ean',
  ],
  codigoErp: ['codigo interno', 'codigo erp', 'cod. interno', 'cod interno', 'cod. erp', 'cod erp', 'codigo', 'cod.', 'cod'],
  marca: ['marca'],
  aplicacao: ['aplicacao'],
  unidade: ['unidade', 'embalagem', 'unid.', 'unid', 'emb.', 'emb', 'un'],
  estoqueMinimo: ['estoque minimo', 'est. minimo', 'est minimo', 'estoque min.', 'estoque min', 'est. min.', 'est. min', 'est min'],
  estoqueErp: ['estoque disponivel', 'estoque disp.', 'estoque disp', 'estoque atual', 'estoque erp', 'estoque', 'disponivel', 'saldo'],
  precoVendaErp: ['preco de venda', 'preco venda', 'pr. venda', 'pr venda', 'valor venda', 'vlr venda', 'preco'],
  custoMedioErp: ['custo ultima', 'custo medio', 'custo ult.', 'custo ult', 'custo med.', 'custo med', 'custo'],
  // Colunas delimitadoras (não importadas, mas marcam o término exato da coluna anterior)
  _ignore: [
    'data ultima', 'data ult.', 'data ult', 'reservado', 'localizacao', 'subgrupo',
    'fornecedor', 'observacao', 'situacao', 'margem', 'status', 'grupo', 'total', 'data', 'ncm',
  ],
};

const HEADER_LABEL_PATTERNS: LabelPattern[] = (
  Object.keys(HEADER_LABELS_BY_FIELD) as DynamicFieldKey[]
)
  .flatMap((field) => HEADER_LABELS_BY_FIELD[field].map((label) => ({ label, field })))
  .sort((a, b) => b.label.length - a.label.length);

function isBoundaryChar(ch: string | undefined): boolean {
  return ch === undefined || /\s/.test(ch);
}

function overlapsOccupied(start: number, end: number, occupied: Array<[number, number]>): boolean {
  return occupied.some(([occStart, occEnd]) => start < occEnd && end > occStart);
}

function parseHeaderColumns(line: string): ColumnSpec[] | null {
  const normalized = normalizeForHeaderMatch(line);
  // Layout TXT Simplificado inicia com "Emp." — não deve ser tratado como TXT dinâmico
  if (/^\s*emp\.?\s+/.test(normalized)) {
    return null;
  }

  const occupied: Array<[number, number]> = [];
  const matched: Array<{ field: DynamicFieldKey; start: number }> = [];
  const seenFields = new Set<DynamicFieldKey>();

  for (const { label, field } of HEADER_LABEL_PATTERNS) {
    let searchFrom = 0;
    while (searchFrom <= normalized.length - label.length) {
      const idx = normalized.indexOf(label, searchFrom);
      if (idx === -1) break;
      searchFrom = idx + 1;

      const end = idx + label.length;
      if (!isBoundaryChar(normalized[idx - 1]) || !isBoundaryChar(normalized[end])) {
        continue;
      }
      if (overlapsOccupied(idx, end, occupied)) {
        continue;
      }
      if (field !== '_ignore' && seenFields.has(field)) {
        continue;
      }

      occupied.push([idx, end]);
      matched.push({ field, start: idx });
      if (field !== '_ignore') {
        seenFields.add(field);
      }
      break;
    }
  }

  const hasDescricao = seenFields.has('descricao');
  const hasCodigo = seenFields.has('codigoErp') || seenFields.has('codigoFabricante');
  if (!hasDescricao || !hasCodigo || matched.length < 3) {
    return null;
  }

  matched.sort((a, b) => a.start - b.start);
  return matched.map((col, idx) => ({
    field: col.field,
    start: col.start,
    end: idx + 1 < matched.length ? matched[idx + 1].start : undefined,
  }));
}

/** Localiza a primeira linha de cabeçalho colunar dinâmico em um relatório TXT. */
export function detectDynamicHeaderLine(lines: string[]): DynamicHeaderMatch | null {
  const scanLimit = Math.min(lines.length, 60);
  for (let i = 0; i < scanLimit; i += 1) {
    const columns = parseHeaderColumns(lines[i]);
    if (columns) {
      return { headerIndex: i, columns };
    }
  }
  return null;
}

const SYSTEM_LINE_REGEX =
  /^(arquivo:|cadastro\b|relatorio\b|total geral\b|total:|subtotal\b|pag\.?:|pagina\b|emissao\b|usuario\b|empresa:|filtros?:|\d{2}\/\d{2}\/\d{2,4}\b)/;

function isSystemOrSeparatorLine(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed) return true;
  if (/^[-=_*.\s]+$/.test(trimmed)) return true;

  const normalized = normalizeForHeaderMatch(trimmed);
  if (SYSTEM_LINE_REGEX.test(normalized)) return true;
  if (/\bpag\.?:\s*\d+/.test(normalized) || /\bpagina\s*:?\s*\d+/.test(normalized)) return true;
  return false;
}

function sliceColumn(line: string, col: ColumnSpec): string {
  if (col.start >= line.length) return '';
  return (col.end === undefined ? line.slice(col.start) : line.slice(col.start, col.end)).trim();
}

/**
 * Faz o parse colunar dinâmico guiado pelas posições dos rótulos no cabeçalho do TXT.
 * Ignora títulos, cabeçalhos repetidos de página e linhas sem código/descrição.
 */
export function parseTxtDinamicoContent(
  input: Buffer | Uint8Array | string,
  precomputedHeader?: DynamicHeaderMatch,
): ParseProdutosResult {
  const text = typeof input === 'string' ? input : decodeWindows1252(input);
  const rawLines = text.split(/\r?\n/);
  if (rawLines.length > 0 && rawLines[rawLines.length - 1] === '') {
    rawLines.pop();
  }

  const header = precomputedHeader ?? detectDynamicHeaderLine(rawLines);
  if (!header) {
    return {
      formatoDetectado: 'TXT_DINAMICO',
      totalLinhasLidas: rawLines.length,
      totalValidos: 0,
      ignorados: 0,
      produtos: [],
    };
  }

  const headerNormalized = normalizeForHeaderMatch(rawLines[header.headerIndex]).trim();
  const deduped = new Map<string, ParsedProdutoImportacao>();
  let ignorados = 0;

  for (let i = header.headerIndex + 1; i < rawLines.length; i += 1) {
    const line = rawLines[i].normalize('NFC');
    if (isSystemOrSeparatorLine(line)) continue;

    const lineNormalized = normalizeForHeaderMatch(line).trim();
    if (lineNormalized === headerNormalized || parseHeaderColumns(line) !== null) {
      continue;
    }

    const values: Partial<Record<DynamicFieldKey, string>> = {};
    for (const col of header.columns) {
      if (col.field === '_ignore') continue;
      values[col.field] = sliceColumn(line, col);
    }

    const codigoFabricante = normalizeOptionalString(values.codigoFabricante);
    const codigoErp = normalizeOptionalString(values.codigoErp) ?? codigoFabricante;
    const descricao = normalizeOptionalString(values.descricao);

    if (!codigoErp || !descricao) {
      ignorados += 1;
      continue;
    }

    const rawUnidade = normalizeOptionalString(values.unidade);

    deduped.set(codigoErp, {
      codigoErp,
      codigoFabricante,
      ean: normalizeEan(values.ean),
      marca: normalizeOptionalString(values.marca),
      descricao,
      aplicacao: normalizeOptionalString(values.aplicacao),
      unidade: rawUnidade ? rawUnidade.toUpperCase() : null,
      estoqueErp: values.estoqueErp ? parseDecimalBr(values.estoqueErp) : null,
      estoqueMinimo: values.estoqueMinimo ? parseDecimalBr(values.estoqueMinimo) : null,
      precoVendaErp: values.precoVendaErp ? parseDecimalBr(values.precoVendaErp) : null,
      custoMedioErp: values.custoMedioErp ? parseDecimalBr(values.custoMedioErp) : null,
    });
  }

  const produtos = Array.from(deduped.values());
  return {
    formatoDetectado: 'TXT_DINAMICO',
    totalLinhasLidas: rawLines.length,
    totalValidos: produtos.length,
    ignorados,
    produtos,
  };
}
