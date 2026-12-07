import { Edit3, Trash2 } from 'lucide-react';
import {
  ListaItemIdentity,
  ListaStatusBadge,
} from '@/components/lista-compra/ListaItemBadges';
import {
  formatDateTimeBr,
  formatDecimalBr,
  formatRelativeDateBr,
} from '@/lib/formatters';
import type { ListaCompraItem } from '@/types/lista-compra';

interface ListaItemsCardsProps {
  items: ListaCompraItem[];
  selectableCount: number;
  allPageSelected: boolean;
  selectedById: Record<string, ListaCompraItem>;
  confirmCancelId: string | null;
  isCanceling: boolean;
  onToggleSelectAll: () => void;
  onToggleSelectItem: (item: ListaCompraItem) => void;
  onEditItem: (item: ListaCompraItem) => void;
  onRequestCancel: (id: string | null) => void;
  onConfirmCancel: (id: string) => void;
}

export function ListaItemsCards({
  items,
  selectableCount,
  allPageSelected,
  selectedById,
  confirmCancelId,
  isCanceling,
  onToggleSelectAll,
  onToggleSelectItem,
  onEditItem,
  onRequestCancel,
  onConfirmCancel,
}: ListaItemsCardsProps) {
  return (
    <>
      {selectableCount > 0 && (
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-2.5 dark:border-slate-800 dark:bg-slate-800/80 md:hidden">
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
            <input
              type="checkbox"
              checked={allPageSelected}
              onChange={onToggleSelectAll}
              className="h-4 w-4 rounded border-slate-300 accent-brand-600"
            />
            <span>Selecionar todos da página ({selectableCount})</span>
          </label>
        </div>
      )}

      <ul className="divide-y divide-slate-200 dark:divide-slate-800 md:hidden">
        {items.map((item) => {
          const isSelectable = item.status === 'A_COMPRAR';
          const isChecked = Boolean(selectedById[item.id]);
          const confirmingCancel = confirmCancelId === item.id;

          return (
            <li
              key={item.id}
              className={`space-y-2.5 p-4 ${
                isChecked
                  ? 'bg-brand-50/60 dark:bg-brand-500/10'
                  : item.urgente && item.status === 'A_COMPRAR'
                    ? 'bg-red-50/30 dark:bg-red-950/20'
                    : ''
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2.5">
                  {isSelectable && (
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => onToggleSelectItem(item)}
                      aria-label={`Selecionar ${item.produto?.descricao ?? item.descricaoLivre ?? 'item'}`}
                      className="mt-1 h-4 w-4 rounded border-slate-300 accent-brand-600"
                    />
                  )}
                  <div className="min-w-0">
                    <ListaItemIdentity item={item} />
                  </div>
                </div>
                <div className="shrink-0">
                  <ListaStatusBadge status={item.status} />
                </div>
              </div>

              <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
                <span>
                  Qtd.:{' '}
                  {item.quantidade !== null ? (
                    <strong className="font-mono text-sm text-slate-900 tabular-nums dark:text-slate-100">
                      {formatDecimalBr(item.quantidade, 3)} {item.produto?.unidade ?? 'UN'}
                    </strong>
                  ) : (
                    <span className="italic text-slate-500 dark:text-slate-400">A definir</span>
                  )}
                </span>
                <span className="tabular-nums" title={formatDateTimeBr(item.createdAt)}>
                  {item.criadoPor.nome} • {formatRelativeDateBr(item.createdAt)}
                </span>
              </div>

              {item.status === 'A_COMPRAR' && (
                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => onEditItem(item)}
                    className="inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Editar</span>
                  </button>

                  {confirmingCancel ? (
                    <>
                      <button
                        type="button"
                        disabled={isCanceling}
                        onClick={() => onConfirmCancel(item.id)}
                        className="inline-flex min-h-10 items-center justify-center rounded-lg bg-red-600 px-3 text-xs font-bold text-white"
                      >
                        Confirmar
                      </button>
                      <button
                        type="button"
                        onClick={() => onRequestCancel(null)}
                        className="inline-flex min-h-10 items-center justify-center rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                      >
                        Não
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onRequestCancel(item.id)}
                      className="inline-flex min-h-10 items-center justify-center gap-1 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-red-700 dark:border-slate-700 dark:bg-slate-800 dark:text-red-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Cancelar</span>
                    </button>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}
