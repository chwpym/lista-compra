import { formatCurrencyBr } from '@/lib/formatters';
import type { PedidoXmlImportacaoRef } from '@/types/pedidos';

export function PedidoXmlSection({
  xmlImportacoes,
}: {
  xmlImportacoes: PedidoXmlImportacaoRef[];
}) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 print:hidden">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
          Notas Fiscais (XML) Vinculadas
        </h3>
        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600 tabular-nums dark:bg-slate-800 dark:text-slate-300">
          {xmlImportacoes.length}
        </span>
      </div>

      {xmlImportacoes.length === 0 ? (
        <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
          Nenhuma NF-e XML importada para este pedido ainda. Quando a mercadoria chegar,
          use <strong>Importar XML para Conferência</strong> (Fase 4).
        </p>
      ) : (
        <ul className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
          {xmlImportacoes.map((xml) => (
            <li
              key={xml.id}
              className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
            >
              <div>
                <span className="font-bold text-slate-900 tabular-nums dark:text-slate-100">
                  NF {xml.numeroNf} / Série {xml.serie}
                </span>
                <span className="ml-2 font-mono text-slate-500 tabular-nums dark:text-slate-400">
                  {xml.chaveAcesso}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-mono font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                  {formatCurrencyBr(xml.valorTotal)}
                </span>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                  {xml.status}
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
