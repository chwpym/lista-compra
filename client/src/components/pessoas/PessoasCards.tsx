import { Edit3, Power } from 'lucide-react';
import { PAPEL_BADGE } from '@/components/pessoas/PessoaBadges';
import { formatDocumento } from '@/lib/formatters';
import type { Pessoa } from '@/types/pessoas';

interface PessoasCardsProps {
  items: Pessoa[];
  isUpdatingStatus: boolean;
  onEdit: (pessoa: Pessoa) => void;
  onToggleStatus: (id: string, ativo: boolean) => void;
}

export function PessoasCards({
  items,
  isUpdatingStatus,
  onEdit,
  onToggleStatus,
}: PessoasCardsProps) {
  return (
    <ul className="divide-y divide-slate-200 dark:divide-slate-800 md:hidden">
      {items.map((pessoa) => {
        const papelBadge = PAPEL_BADGE[pessoa.papel];
        return (
          <li
            key={pessoa.id}
            className={`space-y-3 p-4 ${
              !pessoa.ativo ? 'bg-slate-50 opacity-75 dark:bg-slate-900/50' : ''
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  {pessoa.codigoErp && (
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-bold text-slate-700 tabular-nums dark:bg-slate-800 dark:text-slate-300">
                      ERP: {pessoa.codigoErp}
                    </span>
                  )}
                  <p className="font-semibold text-slate-900 dark:text-slate-100">
                    {pessoa.razaoSocial}
                  </p>
                </div>
                {pessoa.nomeFantasia && (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {pessoa.nomeFantasia}
                  </p>
                )}
              </div>
              <span
                className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                  pessoa.ativo
                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300'
                    : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {pessoa.ativo ? 'Ativo' : 'Inativo'}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
              <span className="rounded border border-slate-200 bg-slate-100 px-2 py-0.5 font-bold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                {pessoa.tipo}
              </span>
              <span
                className={`rounded border px-2 py-0.5 font-semibold ${papelBadge.className}`}
              >
                {papelBadge.label}
              </span>
              <span className="font-mono text-slate-700 tabular-nums dark:text-slate-300">
                {formatDocumento(pessoa.documento, pessoa.tipo)}
              </span>
              {pessoa.telefone && (
                <span className="tabular-nums">• {pessoa.telefone}</span>
              )}
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => onEdit(pessoa)}
                className="inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Editar</span>
              </button>
              <button
                type="button"
                disabled={isUpdatingStatus}
                onClick={() => onToggleStatus(pessoa.id, !pessoa.ativo)}
                className={`inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-lg border px-3 text-xs font-semibold ${
                  pessoa.ativo
                    ? 'border-slate-300 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                    : 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                }`}
              >
                <Power className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{pessoa.ativo ? 'Inativar' : 'Ativar'}</span>
              </button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
