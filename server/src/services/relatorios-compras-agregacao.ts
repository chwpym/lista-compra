import { round2, round4 } from '../lib/numeros';
import type {
  NotaRelatorioInput,
  RelatorioComprasResult,
  RelatorioNotaResumo,
  RelatorioPorFornecedorItem,
  RelatorioTopProdutoItem,
} from './relatorios-compras.types';

function toIsoString(value: Date | string): string {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

function toTimestamp(value: Date | string): number {
  return value instanceof Date ? value.getTime() : new Date(value).getTime();
}

/** Calcula valor unitário convertido para a unidade interna (vUnCom / fatorConversao) com 4 casas. */
export function calcularValorUnitarioConvertido(vUnCom: number, fatorConversao: number): number {
  const fatorValido = Number.isFinite(fatorConversao) && fatorConversao > 0 ? fatorConversao : 1;
  return round4(vUnCom / fatorValido);
}

/** Consolida indicadores gerais, ranking de fornecedores, top 20 produtos e relação de notas. */
export function buildRelatorioCompras(notas: NotaRelatorioInput[]): RelatorioComprasResult {
  const totalNotas = notas.length;
  let totalItensComprados = 0;
  let somaValorTotal = 0;

  const fornecedoresMap = new Map<
    string,
    {
      fornecedorId: string;
      fornecedorNome: string;
      documento: string;
      totalNotas: number;
      totalItens: number;
      valorTotal: number;
      ultimaCompraMs: number;
      dataUltimaCompra: string;
    }
  >();

  const produtosMap = new Map<
    string,
    {
      produtoId: string;
      codigoErp: string | null;
      marca: string | null;
      descricao: string;
      unidade: string;
      quantidadeTotal: number;
      valorTotal: number;
      ultimoPreco: number;
      ultimaCompraMs: number;
      totalCompras: number;
    }
  >();

  for (const nota of notas) {
    const emissaoIso = toIsoString(nota.dataEmissao);
    const emissaoMs = toTimestamp(nota.dataEmissao);
    totalItensComprados += nota.itens.length;
    somaValorTotal += nota.valorTotal;

    const forn = fornecedoresMap.get(nota.fornecedorId);
    if (!forn) {
      fornecedoresMap.set(nota.fornecedorId, {
        fornecedorId: nota.fornecedorId,
        fornecedorNome: nota.fornecedorNome,
        documento: nota.fornecedorDocumento,
        totalNotas: 1,
        totalItens: nota.itens.length,
        valorTotal: nota.valorTotal,
        ultimaCompraMs: emissaoMs,
        dataUltimaCompra: emissaoIso,
      });
    } else {
      forn.totalNotas += 1;
      forn.totalItens += nota.itens.length;
      forn.valorTotal += nota.valorTotal;
      if (emissaoMs > forn.ultimaCompraMs) {
        forn.ultimaCompraMs = emissaoMs;
        forn.dataUltimaCompra = emissaoIso;
      }
    }

    for (const item of nota.itens) {
      if (!item.produtoId) continue;
      const valorUnit = calcularValorUnitarioConvertido(item.vUnCom, item.fatorConversao);
      const prod = produtosMap.get(item.produtoId);

      if (!prod) {
        produtosMap.set(item.produtoId, {
          produtoId: item.produtoId,
          codigoErp: item.produtoCodigoErp,
          marca: item.produtoMarca,
          descricao: item.produtoDescricao ?? item.xProd,
          unidade: item.produtoUnidade ?? item.uCom,
          quantidadeTotal: item.quantidadeConvertida,
          valorTotal: item.vProd,
          ultimoPreco: valorUnit,
          ultimaCompraMs: emissaoMs,
          totalCompras: 1,
        });
      } else {
        prod.quantidadeTotal += item.quantidadeConvertida;
        prod.valorTotal += item.vProd;
        prod.totalCompras += 1;
        if (emissaoMs >= prod.ultimaCompraMs) {
          prod.ultimaCompraMs = emissaoMs;
          prod.ultimoPreco = valorUnit;
        }
      }
    }
  }

  const valorTotalComprado = round2(somaValorTotal);
  const ticketMedioNota = totalNotas > 0 ? round2(valorTotalComprado / totalNotas) : 0;

  const porFornecedor: RelatorioPorFornecedorItem[] = Array.from(fornecedoresMap.values())
    .map((f) => {
      const valorTotal = round2(f.valorTotal);
      return {
        fornecedorId: f.fornecedorId,
        fornecedorNome: f.fornecedorNome,
        documento: f.documento,
        totalNotas: f.totalNotas,
        totalItens: f.totalItens,
        valorTotal,
        participacaoPercentual:
          valorTotalComprado > 0 ? round2((valorTotal / valorTotalComprado) * 100) : 0,
        dataUltimaCompra: f.dataUltimaCompra,
      };
    })
    .sort(
      (a, b) =>
        b.valorTotal - a.valorTotal || a.fornecedorNome.localeCompare(b.fornecedorNome, 'pt-BR'),
    );

  const topProdutos: RelatorioTopProdutoItem[] = Array.from(produtosMap.values())
    .map((p) => {
      const quantidadeTotal = round4(p.quantidadeTotal);
      const valorTotal = round2(p.valorTotal);
      return {
        produtoId: p.produtoId,
        codigoErp: p.codigoErp,
        marca: p.marca,
        descricao: p.descricao,
        unidade: p.unidade,
        quantidadeTotal,
        valorTotal,
        precoMedioUnitario: quantidadeTotal > 0 ? round4(valorTotal / quantidadeTotal) : 0,
        ultimoPreco: p.ultimoPreco,
        totalCompras: p.totalCompras,
      };
    })
    .sort((a, b) => b.valorTotal - a.valorTotal || b.quantidadeTotal - a.quantidadeTotal)
    .slice(0, 20);

  const notasResumo: RelatorioNotaResumo[] = [...notas]
    .sort((a, b) => toTimestamp(b.dataEmissao) - toTimestamp(a.dataEmissao))
    .map((n) => ({
      id: n.id,
      numeroNf: n.numeroNf,
      serie: n.serie,
      dataEmissao: toIsoString(n.dataEmissao),
      valorTotal: round2(n.valorTotal),
      fornecedorId: n.fornecedorId,
      fornecedorNome: n.fornecedorNome,
      fornecedorDocumento: n.fornecedorDocumento,
      pedidoId: n.pedidoId,
      pedidoNumero: n.pedidoNumero,
      totalItens: n.itens.length,
    }));

  return {
    resumoGeral: {
      totalNotas,
      totalItensComprados,
      valorTotalComprado,
      ticketMedioNota,
      fornecedoresAtendidos: porFornecedor.length,
    },
    porFornecedor,
    topProdutos,
    notas: notasResumo,
  };
}
