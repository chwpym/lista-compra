import { Link } from 'react-router-dom';
import { AlertTriangle, ClipboardList, Search } from 'lucide-react';
import { formatDateTimeBr, formatDecimalBr, formatRelativeDateBr } from '@/lib/formatters';
import type { DashboardListaItem } from '@/types/dashboard';

interface DashboardListaPanelProps {
  items: DashboardListaItem[];
  isLoading: boolean;
  onOpenBuscarCatalogo: () => void;
}

export function DashboardListaPanel({
  items,
  isLoading,
  onOpenBuscarCatalogo,
}: DashboardListaPanelProps) {
  return (
    <section
      aria-label="Urgentes e recentes na lista a comprar"
      className="flex flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3.5 dark:border-slate-800/80 sm:px-5">
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            Urgentes e Recentes na Lista
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Itens aguardando compra ordenados por urgência
          </p>
        </div>

        <Link
          to="/lista"
          className="shrink-0 text-xs font-semibold text-brand-700 transition hover:text-brand-600 dark:text-brand-400 dark:hover:text-brand-300"
        >
          Ver lista completa →
        </Link>
      </div>

      {isLoading ? (
        <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="animate-pulse space-y-2 px-4 py-3.5 sm:px-5">
              <div className="h-4 w-3/4 rounded bg-slate-200 dark:bg-slate-800" />
              <div className="h-3 w-1/2 rounded bg-slate-100 dark:bg-slate-800/70" />
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center">
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500">
            <ClipboardList className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
              Lista a comprar vazia
            </p>
            <p className="max-w-xs text-xs text-slate-500 dark:text-slate-400">
              Nenhuma falta pendente neste momento. Busque peças no catálogo ou lance na lista.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenBuscarCatalogo}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-brand-600 px-3.5 text-xs font-semibold text-brand-fg transition hover:bg-brand-700 dark:hover:bg-brand-500"
          >
            <Search className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Adicionar itens do catálogo</span>
          </button>
        </div>
      ) : (
        <ul className="divide-y divide-slate-100 dark:divide-slate-800/80">
          {items.map((item) => (
            <li key={item.id} className="px-4 py-3 transition hover:bg-slate-50/70 dark:hover:bg-slate-800/40 sm:px-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {item.urgente && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-bold tracking-wide text-red-700 uppercase dark:bg-red-950/70 dark:text-red-300">
                        <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                        URGENTE
                      </span>
                    )}
                    {item.codigo && (
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-slate-700 tabular-nums dark:bg-slate-800 dark:text-slate-300">
                        {item.codigo}
                      </span>
                    )}
                    {item.marca && (
                      <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                        {item.marca}
                      </span>
                    )}
                  </div>

                  <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {item.descricao}
                  </p>

                  {item.observacao && (
                    <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                      {item.observacao}
                    </p>
                  )}

                  <p className="text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                    Por <span className="font-medium text-slate-700 dark:text-slate-300">{item.criadoPorNome}</span>{' '}
                    ·{' '}
                    <span title={formatDateTimeBr(item.createdAt)}>
                      {formatRelativeDateBr(item.createdAt)}
                    </span>
                  </p>
                </div>

                <div className="shrink-0 text-right">
                  {item.quantidade !== null ? (
                    <span className="inline-flex items-center rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-800 tabular-nums dark:bg-slate-800 dark:text-slate-100">
                      {formatDecimalBr(item.quantidade, 2)} {item.unidade}
                    </span>
                  ) : (
                    <span className="inline-flex items-center rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-800 dark:border-amber-900/70 dark:bg-amber-950/50 dark:text-amber-300">
                      A definir
                    </span>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
