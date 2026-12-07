import { round2, round4 } from '../lib/numeros';
import type { LinhaCsvRelatorioCompras } from './relatorios-compras.types';

function escapeCsvField(value: string): string {
  if (/[";\r\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

function formatDateCsv(value: Date | string): string {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const dd = String(date.getUTCDate()).padStart(2, '0');
  const mm = String(date.getUTCMonth() + 1).padStart(2, '0');
  const yyyy = date.getUTCFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

function formatNumberCsv(value: number, fractionDigits: number): string {
  return value.toFixed(fractionDigits).replace('.', ',');
}

const CSV_HEADERS = [
  'Data Emissao',
  'NF',
  'Serie',
  'Fornecedor',
  'CNPJ',
  'Codigo ERP',
  'Marca',
  'Produto',
  'Codigo Fornecedor',
  'Qtd Convertida',
  'UN',
  'Valor Unitario',
  'Valor Total',
];

/** Gera CSV com BOM UTF-8 e separador ';' compatível com Excel em português. */
export function gerarCsvRelatorioCompras(linhas: LinhaCsvRelatorioCompras[]): string {
  const rows: string[] = [CSV_HEADERS.join(';')];

  for (const linha of linhas) {
    const cols = [
      formatDateCsv(linha.dataEmissao),
      linha.numeroNf,
      linha.serie,
      linha.fornecedorNome,
      linha.fornecedorDocumento,
      linha.codigoErp ?? '',
      linha.marca ?? '',
      linha.produtoDescricao,
      linha.codigoFornecedor,
      formatNumberCsv(round4(linha.quantidadeConvertida), 4),
      linha.unidade,
      formatNumberCsv(round4(linha.valorUnitarioConvertido), 4),
      formatNumberCsv(round2(linha.valorTotal), 2),
    ];
    rows.push(cols.map(escapeCsvField).join(';'));
  }

  return `\uFEFF${rows.join('\r\n')}`;
}
