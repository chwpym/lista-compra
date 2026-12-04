import { Edit3, Power } from 'lucide-react';
import { PAPEL_BADGE } from '@/components/pessoas/PessoaBadges';
import { formatDocumento } from '@/lib/formatters';
import type { Pessoa } from '@/types/pessoas';

interface PessoasTableProps {
  items: Pessoa[];
  isUpdatingStatus: boolean;
  onEdit: (pessoa: Pessoa) => void;
  onToggleStatus: (id: string, ativo: boolean) => void;
}

export function PessoasTable({
  items,
  isUpdatingStatus,
  onEdit,
  onToggleStatus,
}: PessoasTableProps) {
  return (
    <div
      tabIndex={0}
      role="region"
      aria-label="Lista de fornecedores e pessoas"
      className="hidden overflow-x-auto md:block"
    >
      <table className="w-full border-collapse text-left text-sm">
        <thead className="sticky top-0 border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600 dark:border-slate-800 dark:bg-slate-800/80 dark:text-slate-300">
          <tr>
            <th className="px-4 py-3">Razão Social / Fantasia</th>
            <th className="px-4 py-3">CNPJ / CPF</th>
            <th className="px-4 py-3">Tipo / Papel</th>
            <th className="px-4 py-3">Telefone</th>
            <th className="px-4 py-3">Status</th>
            <th className="px-4 py-3 text-right">Ações</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
          {items.map((pessoa) => {
            const papelBadge = PAPEL_BADGE[pessoa.papel];
            return (
              <tr
                key={pessoa.id}
                className={`transition hover:bg-slate-50/80 dark:hover:bg-slate-800/50 ${
                  !pessoa.ativo ? 'bg-slate-50/60 opacity-70 dark:bg-slate-900/50' : ''
                }`}
              >
                <td className="px-4 py-3">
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
                </td>
                <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-slate-700 tabular-nums dark:text-slate-300">
                  {formatDocumento(pessoa.documento, pessoa.tipo)}
                </td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                      {pessoa.tipo}
                    </span>
                    <span
                      className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold ${papelBadge.className}`}
                    >
                      {papelBadge.label}
                    </span>
                  </div>
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-slate-700 tabular-nums dark:text-slate-300">
                  {pessoa.telefone || '—'}
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      pessoa.ativo
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300'
                        : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {pessoa.ativo ? 'Ativo' : 'Inativo'}
                  </span>
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-right">
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onEdit(pessoa)}
                      className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                    >
                      <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Editar</span>
                    </button>
                    <button
                      type="button"
                      disabled={isUpdatingStatus}
                      onClick={() => onToggleStatus(pessoa.id, !pessoa.ativo)}
                      className={`inline-flex min-h-9 items-center gap-1 rounded-lg border px-2.5 text-xs font-semibold transition ${
                        pessoa.ativo
                          ? 'border-slate-200 bg-white text-slate-600 hover:border-red-200 hover:bg-red-50 hover:text-red-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-red-900 dark:hover:bg-red-950/60 dark:hover:text-red-300'
                          : 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300 dark:hover:bg-emerald-950'
                      }`}
                    >
                      <Power className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{pessoa.ativo ? 'Inativar' : 'Ativar'}</span>
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
