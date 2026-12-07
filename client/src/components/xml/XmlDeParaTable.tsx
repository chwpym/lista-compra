import {
  XmlDeParaRowRight,
  type XmlDeParaRowActions,
} from '@/components/xml/XmlDeParaRowRight';
import { formatCurrencyBr, formatDecimalBr } from '@/lib/formatters';
import type { XmlItemDetalhe, XmlPedidoItemDetalhe } from '@/types/xml';

interface XmlDeParaTableProps {
  itens: XmlItemDetalhe[];
  pedidoItens: XmlPedidoItemDetalhe[];
  ignorados: Set<string>;
  readOnly: boolean;
  savingItemId: string | null;
  actions: XmlDeParaRowActions;
}

export function XmlDeParaTable({
  itens,
  pedidoItens,
  ignorados,
  readOnly,
  savingItemId,
  actions,
}: XmlDeParaTableProps) {
  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
      <div
        tabIndex={0}
        role="region"
        aria-label="Grade De-Para de itens do XML"
        className="hidden overflow-x-auto lg:block"
      >
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800">
              <th
                colSpan={6}
                className="bg-slate-100/90 px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-slate-700 dark:bg-slate-800/90 dark:text-slate-200"
              >
                Produtos no XML (Fornecedor)
              </th>
              <th className="border-l border-slate-200 bg-brand-50/70 px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-brand-700 dark:border-slate-700 dark:bg-brand-500/10 dark:text-brand-300">
                Produto no Sistema &amp; Pedido
              </th>
            </tr>
            <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wide text-slate-600 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-300">
              <th className="w-10 px-3 py-2.5 text-center">#</th>
              <th className="px-3 py-2.5">Cód. Forn.</th>
              <th className="px-3 py-2.5">Descrição XML</th>
              <th className="px-2.5 py-2.5 text-center">UN</th>
              <th className="px-2.5 py-2.5 text-right">Qtd.</th>
              <th className="px-3 py-2.5 text-right">Unit. / Total</th>
              <th className="min-w-[380px] border-l border-slate-200 px-3 py-2.5 dark:border-slate-700">
                Vínculo De-Para
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
            {itens.map((item) => {
              const isIgnorado = ignorados.has(item.id);
              return (
                <tr
                  key={item.id}
                  className={
                    isIgnorado
                      ? 'bg-slate-50/70 opacity-75 dark:bg-slate-900/40'
                      : 'align-top transition hover:bg-slate-50/50 dark:hover:bg-slate-800/30'
                  }
                >
                  <td className="px-3 py-3 text-center font-mono font-bold text-slate-500 tabular-nums dark:text-slate-400">
                    {item.numeroItemXml}
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 font-mono font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                    {item.cProd}
                    {item.cEan && (
                      <p className="mt-0.5 text-[10px] font-normal text-slate-500 tabular-nums dark:text-slate-400">
                        EAN {item.cEan}
                      </p>
                    )}
                  </td>
                  <td className="max-w-xs px-3 py-3 font-medium text-slate-800 dark:text-slate-200">
                    {item.xProd}
                  </td>
                  <td className="whitespace-nowrap px-2.5 py-3 text-center font-mono text-slate-600 dark:text-slate-400">
                    {item.uCom}
                  </td>
                  <td className="whitespace-nowrap px-2.5 py-3 text-right font-mono font-bold text-slate-900 tabular-nums dark:text-slate-100">
                    {formatDecimalBr(item.qCom, 4)}
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 text-right font-mono tabular-nums">
                    <p className="text-slate-700 dark:text-slate-300">
                      {formatCurrencyBr(item.vUnCom)}
                    </p>
                    <p className="text-[11px] font-bold text-slate-900 dark:text-slate-100">
                      {formatCurrencyBr(item.vProd)}
                    </p>
                  </td>
                  <td className="border-l border-slate-200 px-3 py-2.5 dark:border-slate-800">
                    <XmlDeParaRowRight
                      item={item}
                      ignorado={isIgnorado}
                      readOnly={readOnly}
                      isSaving={savingItemId === item.id}
                      pedidoItens={pedidoItens}
                      actions={actions}
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="divide-y divide-slate-200 dark:divide-slate-800 lg:hidden">
        {itens.map((item) => {
          const isIgnorado = ignorados.has(item.id);
          return (
            <div key={item.id} className="space-y-3 p-4">
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-mono font-bold text-slate-500 tabular-nums dark:text-slate-400">
                    #{item.numeroItemXml} · Cód. {item.cProd}
                  </span>
                  <span className="font-mono font-bold text-slate-900 tabular-nums dark:text-slate-100">
                    {formatCurrencyBr(item.vProd)}
                  </span>
                </div>
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {item.xProd}
                </p>
                <p className="font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
                  {formatDecimalBr(item.qCom, 4)} {item.uCom} ×{' '}
                  {formatCurrencyBr(item.vUnCom)}
                  {item.cEan ? ` · EAN ${item.cEan}` : ''}
                </p>
              </div>

              <XmlDeParaRowRight
                item={item}
                ignorado={isIgnorado}
                readOnly={readOnly}
                isSaving={savingItemId === item.id}
                pedidoItens={pedidoItens}
                actions={actions}
              />
            </div>
          );
        })}
      </div>
    </section>
  );
}
