import { Trash2 } from 'lucide-react';
import type { DraftExtraRow } from '@/components/pedidos/GerarPedidoExtraItemForm';
import { formatCurrencyBr, formatDateBr } from '@/lib/formatters';
import type { ListaCompraItem } from '@/types/lista-compra';
import type { SugestaoFornecedorItem } from '@/types/pedidos';

export interface DraftListaRow {
  listaItem: ListaCompraItem;
  quantidadePedida: string;
  valorUnitario: string;
}

interface GerarPedidoItensListProps {
  rows: DraftListaRow[];
  extras: DraftExtraRow[];
  sugestoesByProdutoId: Map<string, SugestaoFornecedorItem>;
  onUpdateRow: (listaItemId: string, patch: Partial<Pick<DraftListaRow, 'quantidadePedida' | 'valorUnitario'>>) => void;
  onRemoveRow: (listaItemId: string) => void;
  onUpdateExtra: (tempId: string, patch: Partial<Pick<DraftExtraRow, 'quantidadePedida' | 'valorUnitario'>>) => void;
  onRemoveExtra: (tempId: string) => void;
}

export function GerarPedidoItensList({
  rows,
  extras,
  sugestoesByProdutoId,
  onUpdateRow,
  onRemoveRow,
  onUpdateExtra,
  onRemoveExtra,
}: GerarPedidoItensListProps) {
  return (
    <div className="space-y-2">
      {rows.map((row) => {
        const { listaItem } = row;
        const prod = listaItem.produto;
        const title = prod
          ? prod.descricao
          : listaItem.descricaoLivre || listaItem.codigoLivre || 'Item avulso';
        const codigo = prod
          ? prod.codigoErp || prod.codigoFabricante
          : listaItem.codigoLivre;
        const marca = prod ? prod.marca : listaItem.marcaLivre;
        const sugestao = prod ? sugestoesByProdutoId.get(prod.id) : undefined;
        const parsedQtd = Number(row.quantidadePedida.replace(',', '.'));
        const needsQtd =
          listaItem.quantidade === null &&
          (!row.quantidadePedida.trim() || !Number.isFinite(parsedQtd) || parsedQtd <= 0);

        return (
          <div
            key={listaItem.id}
            className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-800/70 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center gap-1.5">
                {listaItem.urgente && (
                  <span className="rounded bg-red-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-red-800 dark:bg-red-950/70 dark:text-red-300">
                    Urgente
                  </span>
                )}
                {listaItem.produtoId === null && (
                  <span className="rounded bg-orange-100 px-1.5 py-0.5 text-[10px] font-semibold text-orange-800 dark:bg-orange-950/70 dark:text-orange-300">
                    Sem cadastro
                  </span>
                )}
                {codigo && (
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-slate-800 tabular-nums dark:bg-slate-900 dark:text-slate-200">
                    {codigo}
                  </span>
                )}
                {marca && (
                  <span className="rounded border border-slate-200 px-1.5 py-0.5 text-[11px] font-semibold text-slate-700 dark:border-slate-600 dark:text-slate-300">
                    {marca}
                  </span>
                )}
                <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {title}
                </span>
              </div>

              {listaItem.observacao && (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Obs.: {listaItem.observacao}
                </p>
              )}

              {sugestao && (
                <div className="flex flex-wrap items-center gap-2 text-[11px] text-amber-800 dark:text-amber-300">
                  <span className="rounded bg-amber-50 px-2 py-0.5 font-medium ring-1 ring-amber-200 tabular-nums dark:bg-amber-950/50 dark:ring-amber-800">
                    Cód. forn.: <strong className="font-mono">{sugestao.codigoFornecedor}</strong>
                    {sugestao.ultimoValorCompra !== null && (
                      <>
                        {' '}• Últ. valor:{' '}
                        <strong>{formatCurrencyBr(sugestao.ultimoValorCompra)}</strong>
                      </>
                    )}
                    {sugestao.dataUltimaCompra && (
                      <> ({formatDateBr(sugestao.dataUltimaCompra)})</>
                    )}
                  </span>
                  {sugestao.ultimoValorCompra !== null && (
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateRow(listaItem.id, {
                          valorUnitario: String(sugestao.ultimoValorCompra),
                        })
                      }
                      className="font-bold text-amber-700 underline hover:text-amber-900 dark:text-amber-300 dark:hover:text-amber-200"
                    >
                      Usar valor
                    </button>
                  )}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-end gap-2">
              <div className="w-28">
                <label
                  htmlFor={`qtd-${listaItem.id}`}
                  className={`mb-1 block text-[11px] font-semibold ${
                    needsQtd
                      ? 'text-amber-700 dark:text-amber-400'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Qtd. pedir {needsQtd ? '(obrig.)' : ''}
                </label>
                <input
                  id={`qtd-${listaItem.id}`}
                  type="number"
                  step="any"
                  min="0.0001"
                  placeholder={listaItem.quantidade === null ? 'Informe a qtd.' : 'Qtd.'}
                  value={row.quantidadePedida}
                  onChange={(e) =>
                    onUpdateRow(listaItem.id, { quantidadePedida: e.target.value })
                  }
                  className={`min-h-9 w-full rounded-lg border bg-white px-2.5 text-sm font-semibold text-slate-900 tabular-nums dark:bg-slate-900 dark:text-slate-100 ${
                    needsQtd
                      ? 'border-amber-400 ring-1 ring-amber-300 dark:border-amber-600 dark:ring-amber-800'
                      : 'border-slate-300 dark:border-slate-600'
                  }`}
                />
              </div>

              <div className="w-32">
                <label
                  htmlFor={`val-${listaItem.id}`}
                  className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-300"
                >
                  Vlr. unit. (R$)
                </label>
                <input
                  id={`val-${listaItem.id}`}
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="Opcional"
                  value={row.valorUnitario}
                  onChange={(e) =>
                    onUpdateRow(listaItem.id, { valorUnitario: e.target.value })
                  }
                  className="min-h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-sm text-slate-900 tabular-nums dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>

              <button
                type="button"
                onClick={() => onRemoveRow(listaItem.id)}
                aria-label={`Remover ${title} do pedido`}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-400 transition hover:border-red-200 hover:bg-red-50 hover:text-red-700 dark:border-slate-700 dark:text-slate-400 dark:hover:border-red-900 dark:hover:bg-red-950/60 dark:hover:text-red-300"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        );
      })}

      {extras.map((extra) => {
        const title = extra.produto
          ? extra.produto.descricao
          : extra.descricao || extra.codigo || 'Item extra';
        return (
          <div
            key={extra.tempId}
            className="flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50/40 p-3 dark:border-amber-800/70 dark:bg-amber-950/20 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="rounded bg-amber-200/80 px-1.5 py-0.5 text-[10px] font-bold uppercase text-amber-900 dark:bg-amber-900/70 dark:text-amber-200">
                  Item Extra
                </span>
                <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {title}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-end gap-2">
              <div className="w-24">
                <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                  Qtd. pedir
                </label>
                <input
                  type="number"
                  step="any"
                  min="0.0001"
                  value={extra.quantidadePedida}
                  onChange={(e) =>
                    onUpdateExtra(extra.tempId, { quantidadePedida: e.target.value })
                  }
                  className="min-h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-sm font-semibold text-slate-900 tabular-nums dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>
              <div className="w-32">
                <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                  Vlr. unit. (R$)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={extra.valorUnitario}
                  onChange={(e) =>
                    onUpdateExtra(extra.tempId, { valorUnitario: e.target.value })
                  }
                  className="min-h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-sm text-slate-900 tabular-nums dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>
              <button
                type="button"
                onClick={() => onRemoveExtra(extra.tempId)}
                aria-label="Remover item extra"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-400 transition hover:border-red-200 hover:bg-red-50 hover:text-red-700 dark:border-slate-700 dark:text-slate-400 dark:hover:border-red-900 dark:hover:bg-red-950/60 dark:hover:text-red-300"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
