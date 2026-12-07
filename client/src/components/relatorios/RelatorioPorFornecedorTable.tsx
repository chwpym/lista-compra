import { Building2 } from 'lucide-react';
import { formatCurrencyBr, formatDateBr, formatDecimalBr, formatDocumento } from '@/lib/formatters';
import type { RelatorioPorFornecedorItem } from '@/types/relatorios';

interface RelatorioPorFornecedorTableProps {
  items: RelatorioPorFornecedorItem[];
}

export function RelatorioPorFornecedorTable({ items }: RelatorioPorFornecedorTableProps) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white shadow-2xs dark:border-slate-800 dark:bg-slate-900 print:border-slate-300 print:shadow-none">
      <div className="flex items-center justify-between gap-2 border-b border-slate-200 px-4 py-3 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <Building2 className="h-4 w-4 text-amber-600 dark:text-amber-400" aria-hidden="true" />
          <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            Compras por Fornecedor
          </h2>
        </div>
        <span className="text-xs font-medium text-slate-500 tabular-nums dark:text-slate-400">
          {items.length} fornecedor(es)
        </span>
      </div>

      {/* Desktop table */}
      <div className="hidden overflow-x-auto md:block print:block">
        <table className="w-full border-collapse text-left text-sm">
          <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:bg-slate-800/70 dark:text-slate-400">
            <tr>
              <th className="px-4 py-2.5">Fornecedor</th>
              <th className="px-4 py-2.5 text-right">NFs</th>
              <th className="px-4 py-2.5 text-right">Itens</th>
              <th className="px-4 py-2.5 text-right">Últ. Compra</th>
              <th className="px-4 py-2.5 text-right">Total Comprado</th>
              <th className="w-48 px-4 py-2.5">Participação</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
            {items.map((item) => (
              <tr key={item.fornecedorId} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                <td className="px-4 py-3">
                  <p className="font-semibold text-slate-900 dark:text-slate-100">
                    {item.fornecedorNome}
                  </p>
                  <p className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
                    {formatDocumento(item.documento)}
                  </p>
                </td>
                <td className="px-4 py-3 text-right font-medium text-slate-700 tabular-nums dark:text-slate-300">
                  {item.totalNotas}
                </td>
                <td className="px-4 py-3 text-right text-slate-600 tabular-nums dark:text-slate-400">
                  {item.totalItens}
                </td>
                <td className="px-4 py-3 text-right text-slate-600 tabular-nums dark:text-slate-400">
                  {formatDateBr(item.dataUltimaCompra)}
                </td>
                <td className="px-4 py-3 text-right font-bold text-slate-900 tabular-nums dark:text-slate-100">
                  {formatCurrencyBr(item.valorTotal)}
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className="h-full rounded-full bg-amber-500 dark:bg-amber-400"
                        style={{ width: `${Math.min(100, Math.max(0, item.participacaoPercentual))}%` }}
                      />
                    </div>
                    <span className="w-12 text-right text-xs font-semibold text-slate-700 tabular-nums dark:text-slate-300">
                      {formatDecimalBr(item.participacaoPercentual, 1)}%
                    </span>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile cards */}
      <div className="divide-y divide-slate-200 md:hidden dark:divide-slate-800 print:hidden">
        {items.map((item) => (
          <div key={item.fornecedorId} className="space-y-2 p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate font-semibold text-slate-900 dark:text-slate-100">
                  {item.fornecedorNome}
                </p>
                <p className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
                  {formatDocumento(item.documento)}
                </p>
              </div>
              <p className="shrink-0 text-sm font-bold text-slate-900 tabular-nums dark:text-slate-100">
                {formatCurrencyBr(item.valorTotal)}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div
                  className="h-full rounded-full bg-amber-500 dark:bg-amber-400"
                  style={{ width: `${Math.min(100, Math.max(0, item.participacaoPercentual))}%` }}
                />
              </div>
              <span className="text-xs font-semibold text-slate-700 tabular-nums dark:text-slate-300">
                {formatDecimalBr(item.participacaoPercentual, 1)}%
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 tabular-nums dark:text-slate-400">
              <span>{item.totalNotas} NF(s)</span>
              <span>{item.totalItens} item(ns)</span>
              <span>Últ. compra: {formatDateBr(item.dataUltimaCompra)}</span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
