import { Link } from 'react-router-dom';
import { ExternalLink } from 'lucide-react';
import { formatCurrencyBr, formatDateBr } from '@/lib/formatters';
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
          clique em <strong>Importar XML</strong> acima para fazer a conferência.
        </p>
      ) : (
        <ul className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
          {xmlImportacoes.map((xml) => {
            const conferido = xml.status === 'CONFERIDO';
            return (
              <li
                key={xml.id}
                className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      to={`/xml/${xml.id}`}
                      className="font-bold text-slate-900 underline-offset-2 hover:text-brand-700 hover:underline tabular-nums dark:text-slate-100 dark:hover:text-brand-400"
                    >
                      NF {xml.numeroNf} / Série {xml.serie}
                    </Link>
                    <span className="text-slate-500 tabular-nums dark:text-slate-400">
                      {formatDateBr(xml.dataEmissao)}
                    </span>
                  </div>
                  <p className="mt-0.5 truncate font-mono text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                    {xml.chaveAcesso}
                  </p>
                </div>

                <div className="flex items-center gap-2.5">
                  <span className="font-mono font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                    {formatCurrencyBr(xml.valorTotal)}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      conferido
                        ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/70 dark:text-emerald-300'
                        : 'bg-amber-100 text-amber-900 dark:bg-amber-950/70 dark:text-amber-300'
                    }`}
                  >
                    {conferido ? 'Conferido' : 'Pendente'}
                  </span>
                  <Link
                    to={`/xml/${xml.id}`}
                    className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                  >
                    <span>{conferido ? 'Visualizar' : 'Conferir'}</span>
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </Link>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
