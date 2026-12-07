import { round2, round4 } from '../lib/numeros';
import {
  buildRelatorioCompras,
  calcularValorUnitarioConvertido,
} from './relatorios-compras-agregacao';
import { gerarCsvRelatorioCompras } from './relatorios-compras-csv';
import type {
  ComparativoFornecedorItem,
  EntradaHistoricoPrecoInput,
  HistoricoEntradaItem,
  HistoricoPrecosProdutoResult,
} from './relatorios-compras.types';

export { buildRelatorioCompras, calcularValorUnitarioConvertido, gerarCsvRelatorioCompras };
export type {
  ComparativoFornecedorItem,
  EntradaHistoricoPrecoInput,
  HistoricoEntradaItem,
  HistoricoPrecosProdutoResult,
  LinhaCsvRelatorioCompras,
  NotaRelatorioInput,
  RelatorioComprasResult,
  RelatorioNotaResumo,
  RelatorioPorFornecedorItem,
  RelatorioTopProdutoItem,
} from './relatorios-compras.types';

function toIsoString(value: Date | string): string {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

/** Consolida resumo, comparativo por fornecedor e histórico cronológico de preços de um produto. */
export function buildHistoricoPrecosProduto(
  entradas: EntradaHistoricoPrecoInput[],
): HistoricoPrecosProdutoResult {
  if (entradas.length === 0) {
    return {
      resumo: {
        totalEntradas: 0,
        menorPreco: null,
        maiorPreco: null,
        ultimoPreco: null,
        melhorFornecedorNome: null,
      },
      comparativoFornecedores: [],
      historicoEntradas: [],
    };
  }

  const valoresConvertidos = entradas.map((e) =>
    calcularValorUnitarioConvertido(e.vUnCom, e.fatorConversao),
  );

  const historicoEntradas: HistoricoEntradaItem[] = entradas.map((entrada, index) => {
    const valorAtual = valoresConvertidos[index];
    const valorAnterior =
      index + 1 < valoresConvertidos.length ? valoresConvertidos[index + 1] : null;
    const variacaoPercentual =
      valorAnterior !== null && valorAnterior > 0
        ? round2(((valorAtual - valorAnterior) / valorAnterior) * 100)
        : null;

    return {
      itemId: entrada.itemId,
      xmlImportacaoId: entrada.xmlImportacaoId,
      numeroNf: entrada.numeroNf,
      serie: entrada.serie,
      dataEmissao: toIsoString(entrada.dataEmissao),
      fornecedorId: entrada.fornecedorId,
      fornecedorNome: entrada.fornecedorNome,
      fornecedorDocumento: entrada.fornecedorDocumento,
      codigoFornecedor: entrada.codigoFornecedor,
      uCom: entrada.uCom,
      qCom: round4(entrada.qCom),
      fatorConversao: round4(entrada.fatorConversao),
      quantidadeConvertida: round4(entrada.quantidadeConvertida),
      valorUnitarioConvertido: valorAtual,
      valorTotal: round2(entrada.vProd),
      variacaoPercentual,
    };
  });

  const porFornecedor = new Map<
    string,
    {
      fornecedorId: string;
      fornecedorNome: string;
      documento: string;
      codigoFornecedor: string;
      ultimoValorUnitario: number;
      menorValorUnitario: number;
      maiorValorUnitario: number;
      somaValorTotal: number;
      somaQuantidade: number;
      totalEntradas: number;
      dataUltimaCompra: string;
    }
  >();

  let menorPreco = valoresConvertidos[0];
  let maiorPreco = valoresConvertidos[0];

  entradas.forEach((entrada, index) => {
    const valorUnitario = valoresConvertidos[index];
    if (valorUnitario < menorPreco) menorPreco = valorUnitario;
    if (valorUnitario > maiorPreco) maiorPreco = valorUnitario;

    const existente = porFornecedor.get(entrada.fornecedorId);
    if (!existente) {
      porFornecedor.set(entrada.fornecedorId, {
        fornecedorId: entrada.fornecedorId,
        fornecedorNome: entrada.fornecedorNome,
        documento: entrada.fornecedorDocumento,
        codigoFornecedor: entrada.codigoFornecedor,
        ultimoValorUnitario: valorUnitario,
        menorValorUnitario: valorUnitario,
        maiorValorUnitario: valorUnitario,
        somaValorTotal: entrada.vProd,
        somaQuantidade: entrada.quantidadeConvertida,
        totalEntradas: 1,
        dataUltimaCompra: toIsoString(entrada.dataEmissao),
      });
    } else {
      existente.menorValorUnitario = Math.min(existente.menorValorUnitario, valorUnitario);
      existente.maiorValorUnitario = Math.max(existente.maiorValorUnitario, valorUnitario);
      existente.somaValorTotal += entrada.vProd;
      existente.somaQuantidade += entrada.quantidadeConvertida;
      existente.totalEntradas += 1;
    }
  });

  const comparativoOrdenado = Array.from(porFornecedor.values()).sort(
    (a, b) =>
      a.ultimoValorUnitario - b.ultimoValorUnitario ||
      a.fornecedorNome.localeCompare(b.fornecedorNome, 'pt-BR'),
  );

  const menorUltimoValor = comparativoOrdenado[0]?.ultimoValorUnitario ?? null;

  const comparativoFornecedores: ComparativoFornecedorItem[] = comparativoOrdenado.map((item) => ({
    fornecedorId: item.fornecedorId,
    fornecedorNome: item.fornecedorNome,
    documento: item.documento,
    codigoFornecedor: item.codigoFornecedor,
    ultimoValorUnitario: item.ultimoValorUnitario,
    menorValorUnitario: item.menorValorUnitario,
    maiorValorUnitario: item.maiorValorUnitario,
    valorMedioPonderado:
      item.somaQuantidade > 0
        ? round4(item.somaValorTotal / item.somaQuantidade)
        : item.ultimoValorUnitario,
    quantidadeTotalComprada: round4(item.somaQuantidade),
    totalEntradas: item.totalEntradas,
    dataUltimaCompra: item.dataUltimaCompra,
    isMelhorPreco: menorUltimoValor !== null && item.ultimoValorUnitario === menorUltimoValor,
  }));

  return {
    resumo: {
      totalEntradas: entradas.length,
      menorPreco,
      maiorPreco,
      ultimoPreco: valoresConvertidos[0],
      melhorFornecedorNome: comparativoFornecedores[0]?.fornecedorNome ?? null,
    },
    comparativoFornecedores,
    historicoEntradas,
  };
}
