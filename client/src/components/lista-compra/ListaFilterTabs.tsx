import { Flame, Search, X } from 'lucide-react';
import type {
  ListaCompraResumo,
  StatusListaCompraFilter,
} from '@/types/lista-compra';

const STATUS_TABS: Array<{ key: StatusListaCompraFilter; label: string }> = [
  { key: 'A_COMPRAR', label: 'A Comprar' },
  { key: 'EM_PEDIDO', label: 'Em Pedido' },
  { key: 'CONCLUIDO', label: 'Concluídos' },
  { key: 'CANCELADO', label: 'Cancelados' },
  { key: 'TODOS', label: 'Todos' },
];

interface ListaFilterTabsProps {
  statusFilter: StatusListaCompraFilter;
  onStatusChange: (status: StatusListaCompraFilter) => void;
  searchText: string;
  onSearchChange: (value: string) => void;
  onlyUrgentes: boolean;
  onToggleUrgentes: () => void;
  resumo?: ListaCompraResumo;
}

function getTabCount(
  key: StatusListaCompraFilter,
  resumo?: ListaCompraResumo,
): number | null {
  if (!resumo) return null;
  switch (key) {
    case 'A_COMPRAR':
      return resumo.aComprar;
    case 'EM_PEDIDO':
      return resumo.emPedido;
    case 'CONCLUIDO':
      return resumo.concluidos;
    case 'CANCELADO':
      return resumo.cancelados;
    case 'TODOS':
      return resumo.todos;
  }
}

export function ListaFilterTabs({
  statusFilter,
  onStatusChange,
  searchText,
  onSearchChange,
  onlyUrgentes,
  onToggleUrgentes,
  resumo,
}: ListaFilterTabsProps) {
  return (
    <section
      aria-label="Filtros da lista de compras"
      className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900"
    >
      <div
        role="tablist"
        aria-label="Filtrar itens por status"
        className="flex flex-nowrap items-center overflow-x-auto border-b border-slate-200 px-2 pt-1 dark:border-slate-800"
      >
        {STATUS_TABS.map((tab) => {
          const isSelected = statusFilter === tab.key;
          const count = getTabCount(tab.key, resumo);
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => onStatusChange(tab.key)}
              className={`AppTabs-tab inline-flex shrink-0 items-center gap-2 px-3.5 py-3 text-sm font-semibold whitespace-nowrap transition ${
                isSelected
                  ? 'text-brand-700 dark:text-brand-400'
                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              <span>{tab.label}</span>
              {count !== null && (
                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-bold tabular-nums ${
                    isSelected
                      ? 'bg-brand-50 text-brand-700 ring-1 ring-brand-200 dark:bg-brand-500/15 dark:text-brand-300 dark:ring-brand-500/30'
                      : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchText}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Buscar por código, marca, descrição, aplicação ou observação..."
            aria-label="Buscar itens na lista"
            className="min-h-10 w-full rounded-lg border border-slate-300 bg-white pr-9 pl-9 text-sm text-slate-900 placeholder:text-slate-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
          />
          {searchText && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Limpar busca"
              className="absolute top-1/2 right-2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-700 dark:hover:text-slate-200"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={onToggleUrgentes}
          aria-pressed={onlyUrgentes}
          className={`inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-lg border px-3 text-xs font-bold transition ${
            onlyUrgentes
              ? 'border-red-400 bg-red-100 text-red-900 shadow-xs dark:border-red-700 dark:bg-red-950/80 dark:text-red-200'
              : 'border-red-200 bg-red-50/60 text-red-800 hover:bg-red-100/70 dark:border-red-900/70 dark:bg-red-950/30 dark:text-red-300 dark:hover:bg-red-950/50'
          }`}
        >
          <Flame className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Somente Urgentes</span>
          {resumo && resumo.urgentes > 0 && (
            <span className="rounded-full bg-red-600 px-1.5 py-0.5 text-[10px] font-extrabold text-white tabular-nums">
              {resumo.urgentes}
            </span>
          )}
        </button>
      </div>
    </section>
  );
}
