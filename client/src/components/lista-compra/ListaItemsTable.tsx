import { Link } from 'react-router-dom';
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

interface ListaItemsTableProps {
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

export function ListaItemsTable({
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
}: ListaItemsTableProps) {
  return (
    <div
      tabIndex={0}
      role="region"
      aria-label="Itens da lista de compras"
      className="hidden overflow-x-auto md:block"
    >
      <table className="w-full border-collapse text-left text-sm">
        <thead className="sticky top-0 border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600 dark:border-slate-800 dark:bg-slate-800/80 dark:text-slate-300">
          <tr>
            <th className="w-11 px-4 py-3 text-center">
              {selectableCount > 0 && (
                <input
                  type="checkbox"
                  checked={allPageSelected}
                  onChange={onToggleSelectAll}
                  aria-label="Selecionar todos os itens da página"
                  className="h-4 w-4 rounded border-slate-300 accent-brand-600"
                />
              )}
            </th>
            <th className="px-4 py-3">Peça / Descrição</th>
            <th className="px-4 py-3 text-right">Qtd.</th>
            <th className="px-4 py-3">Status</th>
            <th className="px-4 py-3">Lançado por</th>
            <th className="px-4 py-3 text-right">Ações</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
          {items.map((item) => {
            const isSelectable = item.status === 'A_COMPRAR';
            const isChecked = Boolean(selectedById[item.id]);
            const confirmingCancel = confirmCancelId === item.id;

            return (
              <tr
                key={item.id}
                className={`transition ${
                  isChecked
                    ? 'bg-brand-50/60 dark:bg-brand-500/10'
                    : item.urgente && item.status === 'A_COMPRAR'
                      ? 'bg-red-50/30 hover:bg-red-50/50 dark:bg-red-950/20 dark:hover:bg-red-950/30'
                      : 'hover:bg-slate-50/80 dark:hover:bg-slate-800/50'
                }`}
              >
                <td className="px-4 py-3 text-center">
                  {isSelectable && (
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => onToggleSelectItem(item)}
                      aria-label={`Selecionar ${item.produto?.descricao ?? item.descricaoLivre ?? 'item'}`}
                      className="h-4 w-4 rounded border-slate-300 accent-brand-600"
                    />
                  )}
                </td>
                <td className="px-4 py-3">
                  <ListaItemIdentity item={item} />
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-right font-mono text-sm font-bold text-slate-900 tabular-nums dark:text-slate-100">
                  {item.quantidade !== null ? (
                    <>
                      {formatDecimalBr(item.quantidade, 3)}{' '}
                      <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                        {item.produto?.unidade ?? 'UN'}
                      </span>
                    </>
                  ) : (
                    <span className="font-sans text-xs font-medium italic text-slate-400 dark:text-slate-500">
                      A definir
                    </span>
                  )}
                </td>
                <td className="whitespace-nowrap px-4 py-3">
                  <ListaStatusBadge status={item.status} />
                </td>
                <td className="whitespace-nowrap px-4 py-3">
                  <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    {item.criadoPor.nome}
                  </p>
                  <p
                    className="text-[11px] text-slate-500 tabular-nums dark:text-slate-400"
                    title={formatDateTimeBr(item.createdAt)}
                  >
                    {formatRelativeDateBr(item.createdAt)}
                  </p>
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-right">
                  {item.status === 'A_COMPRAR' ? (
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onEditItem(item)}
                        className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                      >
                        <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Editar</span>
                      </button>

                      {confirmingCancel ? (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            disabled={isCanceling}
                            onClick={() => onConfirmCancel(item.id)}
                            className="inline-flex min-h-9 items-center rounded-lg bg-red-600 px-2.5 text-xs font-bold text-white hover:bg-red-700 disabled:opacity-50"
                          >
                            Confirmar
                          </button>
                          <button
                            type="button"
                            onClick={() => onRequestCancel(null)}
                            className="inline-flex min-h-9 items-center rounded-lg border border-slate-200 bg-white px-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                          >
                            Não
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onRequestCancel(item.id)}
                          aria-label="Cancelar item da lista"
                          title="Cancelar item"
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition hover:border-red-200 hover:bg-red-50 hover:text-red-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400 dark:hover:border-red-900 dark:hover:bg-red-950/60 dark:hover:text-red-300"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  ) : item.status === 'EM_PEDIDO' && item.pedidoItem?.pedido ? (
                    <Link
                      to={`/pedidos/${item.pedidoItem.pedido.id}`}
                      className="inline-flex min-h-9 items-center rounded-lg border border-sky-200 bg-sky-50 px-2.5 text-xs font-semibold text-sky-900 hover:bg-sky-100 dark:border-sky-800/80 dark:bg-sky-950/50 dark:text-sky-200 dark:hover:bg-sky-950/80"
                    >
                      Abrir Pedido
                    </Link>
                  ) : (
                    <span className="text-xs text-slate-400 dark:text-slate-500">—</span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
