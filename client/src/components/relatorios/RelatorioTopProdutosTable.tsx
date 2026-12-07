import { Package } from 'lucide-react';
import { formatCurrencyBr, formatDecimalBr } from '@/lib/formatters';
import type { RelatorioTopProdutoItem } from '@/types/relatorios';

interface RelatorioTopProdutosTableProps {
  items: RelatorioTopProdutoItem[];
}

export function RelatorioTopProdutosTable({ items }: RelatorioTopProdutosTableProps) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white shadow-2xs dark:border-slate-800 dark:bg-slate-900 print:border-slate-300 print:shadow-none">
      <div className="flex items-center justify-between gap-2 border-b border-slate-200 px-4 py-3 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <Package className="h-4 w-4 text-amber-600 dark:text-amber-400" aria-hidden="true" />
          <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            Top 20 Peças Mais Compradas
          </h2>
        </div>
        <span className="text-xs font-medium text-slate-500 tabular-nums dark:text-slate-400">
          {items.length} produto(s)
        </span>
      </div>

      {items.length === 0 ? (
        <p className="px-4 py-6 text-center text-sm text-slate-500 dark:text-slate-400">
          Nenhum produto vinculado nas notas deste período.
        </p>
      ) : (
        <>
          <div className="hidden overflow-x-auto md:block print:block">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:bg-slate-800/70 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-2.5">Produto</th>
                  <th className="px-4 py-2.5 text-right">Compras</th>
                  <th className="px-4 py-2.5 text-right">Qtd Total</th>
                  <th className="px-4 py-2.5 text-right">Preço Médio</th>
                  <th className="px-4 py-2.5 text-right">Último Preço</th>
                  <th className="px-4 py-2.5 text-right">Valor Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {items.map((item) => (
                  <tr key={item.produtoId} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-2.5">
                      <p className="font-semibold text-slate-900 dark:text-slate-100">
                        {item.descricao}
                      </p>
                      <p className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
                        {item.codigoErp ? `ERP: ${item.codigoErp}` : 'Sem código ERP'}
                        {item.marca ? ` • ${item.marca}` : ''}
                      </p>
                    </td>
                    <td className="px-4 py-2.5 text-right text-slate-600 tabular-nums dark:text-slate-400">
                      {item.totalCompras}x
                    </td>
                    <td className="px-4 py-2.5 text-right font-medium text-slate-700 tabular-nums dark:text-slate-300">
                      {formatDecimalBr(item.quantidadeTotal)} {item.unidade}
                    </td>
                    <td className="px-4 py-2.5 text-right text-slate-700 tabular-nums dark:text-slate-300">
                      {formatCurrencyBr(item.precoMedioUnitario)}
                    </td>
                    <td className="px-4 py-2.5 text-right text-slate-700 tabular-nums dark:text-slate-300">
                      {formatCurrencyBr(item.ultimoPreco)}
                    </td>
                    <td className="px-4 py-2.5 text-right font-bold text-slate-900 tabular-nums dark:text-slate-100">
                      {formatCurrencyBr(item.valorTotal)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="divide-y divide-slate-200 md:hidden dark:divide-slate-800 print:hidden">
            {items.map((item) => (
              <div key={item.produtoId} className="space-y-1.5 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900 dark:text-slate-100">
                      {item.descricao}
                    </p>
                    <p className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
                      {item.codigoErp ? `ERP: ${item.codigoErp}` : 'Sem ERP'}
                      {item.marca ? ` • ${item.marca}` : ''}
                    </p>
                  </div>
                  <p className="shrink-0 text-sm font-bold text-slate-900 tabular-nums dark:text-slate-100">
                    {formatCurrencyBr(item.valorTotal)}
                  </p>
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600 tabular-nums dark:text-slate-400">
                  <span>
                    Qtd: {formatDecimalBr(item.quantidadeTotal)} {item.unidade} ({item.totalCompras}x)
                  </span>
                  <span>Médio: {formatCurrencyBr(item.precoMedioUnitario)}</span>
                  <span>Últ.: {formatCurrencyBr(item.ultimoPreco)}</span>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
