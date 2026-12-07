import { Link } from 'react-router-dom';
import { ExternalLink, FileCode2 } from 'lucide-react';
import { formatCurrencyBr, formatDateBr, formatDocumento } from '@/lib/formatters';
import type { RelatorioNotaResumo } from '@/types/relatorios';

interface RelatorioNotasTableProps {
  notas: RelatorioNotaResumo[];
}

export function RelatorioNotasTable({ notas }: RelatorioNotasTableProps) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white shadow-2xs dark:border-slate-800 dark:bg-slate-900 print:border-slate-300 print:shadow-none">
      <div className="flex items-center justify-between gap-2 border-b border-slate-200 px-4 py-3 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <FileCode2 className="h-4 w-4 text-brand-600 dark:text-brand-400" aria-hidden="true" />
          <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            Notas Fiscais Conferidas
          </h2>
        </div>
        <span className="text-xs font-medium text-slate-500 tabular-nums dark:text-slate-400">
          {notas.length} nota(s)
        </span>
      </div>

      <div className="hidden overflow-x-auto md:block print:block">
        <table className="w-full border-collapse text-left text-sm">
          <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:bg-slate-800/70 dark:text-slate-400">
            <tr>
              <th className="px-4 py-2.5">Emissão</th>
              <th className="px-4 py-2.5">NF-e / Série</th>
              <th className="px-4 py-2.5">Fornecedor</th>
              <th className="px-4 py-2.5">Pedido</th>
              <th className="px-4 py-2.5 text-right">Itens</th>
              <th className="px-4 py-2.5 text-right">Valor Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
            {notas.map((nota) => (
              <tr key={nota.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                <td className="px-4 py-2.5 text-slate-600 tabular-nums dark:text-slate-300">
                  {formatDateBr(nota.dataEmissao)}
                </td>
                <td className="px-4 py-2.5 tabular-nums">
                  <Link
                    to={`/xml/${nota.id}`}
                    className="inline-flex items-center gap-1 font-semibold text-brand-700 hover:underline dark:text-brand-400"
                  >
                    <span>
                      {nota.numeroNf} / {nota.serie}
                    </span>
                    <ExternalLink className="h-3.5 w-3.5 print:hidden" aria-hidden="true" />
                  </Link>
                </td>
                <td className="px-4 py-2.5">
                  <p className="font-medium text-slate-900 dark:text-slate-100">
                    {nota.fornecedorNome}
                  </p>
                  <p className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
                    {formatDocumento(nota.fornecedorDocumento)}
                  </p>
                </td>
                <td className="px-4 py-2.5 tabular-nums">
                  {nota.pedidoId && nota.pedidoNumero !== null ? (
                    <Link
                      to={`/pedidos/${nota.pedidoId}`}
                      className="inline-flex items-center gap-1 font-semibold text-slate-700 hover:text-brand-700 hover:underline dark:text-slate-300 dark:hover:text-brand-400"
                    >
                      <span>#{nota.pedidoNumero}</span>
                      <ExternalLink className="h-3 w-3 print:hidden" aria-hidden="true" />
                    </Link>
                  ) : (
                    <span className="text-xs text-slate-400 dark:text-slate-500">—</span>
                  )}
                </td>
                <td className="px-4 py-2.5 text-right text-slate-600 tabular-nums dark:text-slate-400">
                  {nota.totalItens}
                </td>
                <td className="px-4 py-2.5 text-right font-bold text-slate-900 tabular-nums dark:text-slate-100">
                  {formatCurrencyBr(nota.valorTotal)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="divide-y divide-slate-200 md:hidden dark:divide-slate-800 print:hidden">
        {notas.map((nota) => (
          <div key={nota.id} className="space-y-1.5 p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <Link
                  to={`/xml/${nota.id}`}
                  className="inline-flex items-center gap-1 text-sm font-bold text-brand-700 hover:underline tabular-nums dark:text-brand-400"
                >
                  <span>
                    NF {nota.numeroNf}/{nota.serie}
                  </span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
                <p className="truncate text-sm font-medium text-slate-800 dark:text-slate-200">
                  {nota.fornecedorNome}
                </p>
              </div>
              <p className="shrink-0 text-sm font-bold text-slate-900 tabular-nums dark:text-slate-100">
                {formatCurrencyBr(nota.valorTotal)}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 tabular-nums dark:text-slate-400">
              <span>Emissão: {formatDateBr(nota.dataEmissao)}</span>
              <span>{nota.totalItens} item(ns)</span>
              {nota.pedidoId && nota.pedidoNumero !== null && (
                <Link
                  to={`/pedidos/${nota.pedidoId}`}
                  className="font-semibold text-slate-700 hover:underline dark:text-slate-300"
                >
                  Pedido #{nota.pedidoNumero}
                </Link>
              )}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
