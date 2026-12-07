import { Link } from 'react-router-dom';
import { ShoppingCart } from 'lucide-react';
import { PedidoStatusBadge } from '@/components/pedidos/PedidoStatusBadges';
import { formatCurrencyBr, formatDateTimeBr, formatRelativeDateBr } from '@/lib/formatters';
import type { DashboardPedidoEmAndamento } from '@/types/dashboard';

interface DashboardPedidosPanelProps {
  pedidos: DashboardPedidoEmAndamento[];
  isLoading: boolean;
}

export function DashboardPedidosPanel({ pedidos, isLoading }: DashboardPedidosPanelProps) {
  return (
    <section
      aria-label="Pedidos de compra em andamento"
      className="flex flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3.5 dark:border-slate-800/80 sm:px-5">
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            Pedidos em Andamento
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Pedidos abertos ou com recebimento parcial
          </p>
        </div>

        <Link
          to="/pedidos"
          className="shrink-0 text-xs font-semibold text-brand-700 transition hover:text-brand-600 dark:text-brand-400 dark:hover:text-brand-300"
        >
          Ver todos os pedidos →
        </Link>
      </div>

      {isLoading ? (
        <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="animate-pulse space-y-2 px-4 py-3.5 sm:px-5">
              <div className="h-4 w-2/3 rounded bg-slate-200 dark:bg-slate-800" />
              <div className="h-2.5 w-full rounded bg-slate-100 dark:bg-slate-800/70" />
            </div>
          ))}
        </div>
      ) : pedidos.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center">
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500">
            <ShoppingCart className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
              Nenhum pedido em andamento
            </p>
            <p className="max-w-xs text-xs text-slate-500 dark:text-slate-400">
              Selecione itens na Lista a Comprar para gerar novos pedidos por fornecedor.
            </p>
          </div>
          <Link
            to="/lista"
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-800 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
          >
            Ir para Lista a Comprar
          </Link>
        </div>
      ) : (
        <ul className="divide-y divide-slate-100 dark:divide-slate-800/80">
          {pedidos.map((pedido) => {
            const barWidth = Math.max(0, Math.min(100, pedido.percentualRecebido));
            return (
              <li key={pedido.id}>
                <Link
                  to={`/pedidos/${pedido.id}`}
                  className="block space-y-2.5 px-4 py-3.5 transition hover:bg-slate-50/80 dark:hover:bg-slate-800/40 sm:px-5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-slate-900 tabular-nums dark:text-slate-100">
                          Pedido #{pedido.numero}
                        </span>
                        <PedidoStatusBadge status={pedido.status} />
                      </div>
                      <p className="truncate text-xs font-medium text-slate-600 dark:text-slate-300">
                        {pedido.fornecedorNome}
                      </p>
                    </div>

                    <div className="shrink-0 text-right">
                      {pedido.valorTotalEstimado !== null && (
                        <p className="text-xs font-bold text-slate-800 tabular-nums dark:text-slate-100">
                          {formatCurrencyBr(pedido.valorTotalEstimado)}
                        </p>
                      )}
                      <p
                        title={formatDateTimeBr(pedido.createdAt)}
                        className="text-[11px] text-slate-500 tabular-nums dark:text-slate-400"
                      >
                        {formatRelativeDateBr(pedido.createdAt)}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500 tabular-nums dark:text-slate-400">
                      <span>
                        {pedido.itensRecebidos}/{pedido.totalItens}{' '}
                        {pedido.totalItens === 1 ? 'item recebido' : 'itens recebidos'}
                      </span>
                      <span>{pedido.percentualRecebido}%</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                      <div
                        className={`h-full rounded-full transition-all ${
                          barWidth >= 100
                            ? 'bg-emerald-500'
                            : barWidth > 0
                              ? 'bg-brand-500'
                              : 'bg-slate-300 dark:bg-slate-700'
                        }`}
                        style={{ width: `${barWidth}%` }}
                      />
                    </div>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
