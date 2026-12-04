import type { DraftExtraRow } from '@/components/pedidos/GerarPedidoExtraItemForm';
import type { DraftListaRow } from '@/components/pedidos/GerarPedidoItensList';
import type { CreatePedidoPayload, SugestaoFornecedorItem } from '@/types/pedidos';

export function computeTotalEstimado(
  rows: DraftListaRow[],
  extras: DraftExtraRow[],
): number | null {
  let sum = 0;
  let hasValue = false;
  for (const row of [...rows, ...extras]) {
    const q = Number(row.quantidadePedida.replace(',', '.'));
    const v = Number(row.valorUnitario.replace(',', '.'));
    if (row.valorUnitario.trim() && Number.isFinite(q) && Number.isFinite(v)) {
      hasValue = true;
      sum += q * v;
    }
  }
  return hasValue ? sum : null;
}

export function applySuggestedPricesToRows<
  T extends { valorUnitario: string },
>(
  items: T[],
  getProdutoId: (item: T) => string | null | undefined,
  sugestoesByProdutoId: Map<string, SugestaoFornecedorItem>,
): T[] {
  return items.map((item) => {
    const pid = getProdutoId(item);
    const sug = pid ? sugestoesByProdutoId.get(pid) : undefined;
    return sug?.ultimoValorCompra !== null && sug?.ultimoValorCompra !== undefined
      ? { ...item, valorUnitario: String(sug.ultimoValorCompra) }
      : item;
  });
}

export function buildCreatePedidoPayload(params: {
  empresaId: string;
  fornecedorId: string | null;
  observacao: string;
  rows: DraftListaRow[];
  extras: DraftExtraRow[];
}): { payload?: CreatePedidoPayload; error?: string } {
  if (!params.fornecedorId) {
    return { error: 'Selecione um fornecedor para emitir o pedido.' };
  }
  if (params.rows.length === 0 && params.extras.length === 0) {
    return { error: 'O pedido precisa conter ao menos 1 item.' };
  }

  const itensLista: NonNullable<CreatePedidoPayload['itensLista']> = [];
  for (const row of params.rows) {
    const qtd = Number(row.quantidadePedida.replace(',', '.'));
    if (!row.quantidadePedida.trim() || !Number.isFinite(qtd) || qtd <= 0) {
      return {
        error:
          'Informe a quantidade (maior que zero) para todos os itens antes de confirmar o pedido.',
      };
    }
    let valor: number | null = null;
    if (row.valorUnitario.trim()) {
      const parsed = Number(row.valorUnitario.replace(',', '.'));
      if (!Number.isFinite(parsed) || parsed < 0) {
        return { error: 'Há um valor unitário inválido na lista de itens.' };
      }
      valor = parsed;
    }
    itensLista.push({
      listaItemId: row.listaItem.id,
      quantidadePedida: qtd,
      valorUnitario: valor,
    });
  }

  const itensExtras: NonNullable<CreatePedidoPayload['itensExtras']> = [];
  for (const extra of params.extras) {
    const qtd = Number(extra.quantidadePedida.replace(',', '.'));
    if (!Number.isFinite(qtd) || qtd <= 0) {
      return { error: 'Todas as quantidades dos itens extras devem ser maiores que zero.' };
    }
    let valor: number | null = null;
    if (extra.valorUnitario.trim()) {
      const parsed = Number(extra.valorUnitario.replace(',', '.'));
      if (!Number.isFinite(parsed) || parsed < 0) {
        return { error: 'Há um valor unitário inválido nos itens extras.' };
      }
      valor = parsed;
    }
    itensExtras.push({
      produtoId: extra.produto?.id ?? null,
      descricao: extra.produto ? null : extra.descricao || null,
      marca: extra.produto ? null : extra.marca || null,
      codigo: extra.produto ? null : extra.codigo || null,
      quantidadePedida: qtd,
      valorUnitario: valor,
    });
  }

  return {
    payload: {
      empresaId: params.empresaId,
      fornecedorId: params.fornecedorId,
      observacao: params.observacao.trim() || null,
      itensLista,
      itensExtras,
    },
  };
}

export function buildLoteListaPayload(
  empresaId: string,
  selectedList: Array<{
    produto: { id: string; descricao: string };
    quantidade: string;
    urgente: boolean;
    observacao: string;
  }>,
): {
  itens?: Array<{
    produtoId: string;
    quantidade: number | null;
    urgente: boolean;
    observacao: string | null;
  }>;
  error?: string;
} {
  const itens: Array<{
    produtoId: string;
    quantidade: number | null;
    urgente: boolean;
    observacao: string | null;
  }> = [];

  for (const draft of selectedList) {
    let qtdNum: number | null = null;
    if (draft.quantidade.trim().length > 0) {
      const parsed = Number(draft.quantidade.replace(',', '.'));
      if (!Number.isFinite(parsed) || parsed <= 0) {
        return {
          error: `Quantidade inválida para "${draft.produto.descricao}". Informe > 0 ou deixe vazio.`,
        };
      }
      qtdNum = parsed;
    }
    itens.push({
      produtoId: draft.produto.id,
      quantidade: qtdNum,
      urgente: draft.urgente,
      observacao: draft.observacao.trim() || null,
    });
  }

  return empresaId ? { itens } : { error: 'Empresa ativa não selecionada.' };
}
