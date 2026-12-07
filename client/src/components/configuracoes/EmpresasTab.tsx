import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Building2, CheckCircle2, Pencil, Plus, Power } from 'lucide-react';
import { EmpresaModal } from '@/components/configuracoes/EmpresaModal';
import { ApiError, apiFetch } from '@/lib/api';
import { formatCnpj } from '@/lib/formatters';
import type { EmpresaAdmin } from '@/types/configuracoes';

export function EmpresasTab() {
  const queryClient = useQueryClient();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingEmpresa, setEditingEmpresa] = useState<EmpresaAdmin | null>(null);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const [feedbackSuccess, setFeedbackSuccess] = useState<string | null>(null);

  const empresasQuery = useQuery({
    queryKey: ['empresas', 'todas'],
    queryFn: async () => {
      const data = await apiFetch<{ empresas: EmpresaAdmin[] }>('/api/empresas/todas');
      return data.empresas;
    },
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, ativa }: { id: string; ativa: boolean }) =>
      apiFetch<{ empresa: EmpresaAdmin }>(`/api/empresas/${id}/status`, {
        method: 'PATCH',
        body: { ativa },
      }),
    onSuccess: ({ empresa }) => {
      setFeedbackError(null);
      setFeedbackSuccess(
        `Empresa ${empresa.codigoErp} — ${empresa.razaoSocial} ${empresa.ativa ? 'ativada' : 'inativada'} com sucesso.`,
      );
      void queryClient.invalidateQueries({ queryKey: ['empresas'] });
    },
    onError: (error) => {
      setFeedbackSuccess(null);
      setFeedbackError(
        error instanceof ApiError
          ? error.message
          : 'Não foi possível alterar o status da empresa.',
      );
    },
  });

  const empresas = empresasQuery.data ?? [];
  const totalAtivas = empresas.filter((item) => item.ativa).length;

  const handleOpenCreate = () => {
    setFeedbackError(null);
    setFeedbackSuccess(null);
    setEditingEmpresa(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (empresa: EmpresaAdmin) => {
    setFeedbackError(null);
    setFeedbackSuccess(null);
    setEditingEmpresa(empresa);
    setModalOpen(true);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Empresas e Filiais
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Personalize a matriz ou cadastre filiais. Quando houver 2 ou mais empresas ativas, o
            seletor de filial é exibido automaticamente no cabeçalho.
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenCreate}
          className="inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-brand-fg shadow-xs transition hover:bg-brand-700 dark:hover:bg-brand-500"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Nova Empresa</span>
        </button>
      </div>

      {feedbackError && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/70 dark:bg-red-950/50 dark:text-red-300"
        >
          {feedbackError}
        </div>
      )}

      {feedbackSuccess && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{feedbackSuccess}</span>
        </div>
      )}

      {empresasQuery.isLoading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
          Carregando empresas...
        </div>
      ) : empresasQuery.isError ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center text-sm text-red-700 dark:border-red-900/70 dark:bg-red-950/50 dark:text-red-300">
          Não foi possível carregar as empresas.
        </div>
      ) : empresas.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-slate-700 dark:bg-slate-900">
          <Building2 className="h-8 w-8 text-slate-400" aria-hidden="true" />
          <p className="mt-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
            Nenhuma empresa cadastrada
          </p>
        </div>
      ) : (
        <>
          <div className="hidden overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900 md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3">Código ERP</th>
                  <th className="px-4 py-3">Razão Social</th>
                  <th className="px-4 py-3">CNPJ</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {empresas.map((empresa) => {
                  const isLastActive = empresa.ativa && totalAtivas <= 1;
                  return (
                    <tr
                      key={empresa.id}
                      className="transition hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                    >
                      <td className="px-4 py-3 font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                        {empresa.codigoErp}
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-800 dark:text-slate-200">
                        {empresa.razaoSocial}
                      </td>
                      <td className="px-4 py-3 tabular-nums text-slate-600 dark:text-slate-300">
                        {empresa.cnpj ? formatCnpj(empresa.cnpj) : '—'}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            empresa.ativa
                              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                              : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                          }`}
                        >
                          {empresa.ativa ? 'Ativa' : 'Inativa'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(empresa)}
                            className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 px-2.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Editar</span>
                          </button>
                          <button
                            type="button"
                            disabled={isLastActive || statusMutation.isPending}
                            title={
                              isLastActive
                                ? 'Não é possível inativar a última empresa ativa'
                                : undefined
                            }
                            onClick={() =>
                              statusMutation.mutate({ id: empresa.id, ativa: !empresa.ativa })
                            }
                            className={`inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 text-xs font-medium transition disabled:cursor-not-allowed disabled:opacity-40 ${
                              empresa.ativa
                                ? 'border-red-200 text-red-700 hover:bg-red-50 dark:border-red-900/60 dark:text-red-300 dark:hover:bg-red-950/50'
                                : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50 dark:border-emerald-800 dark:text-emerald-300 dark:hover:bg-emerald-950/50'
                            }`}
                          >
                            <Power className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{empresa.ativa ? 'Inativar' : 'Ativar'}</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="space-y-3 md:hidden">
            {empresas.map((empresa) => {
              const isLastActive = empresa.ativa && totalAtivas <= 1;
              return (
                <article
                  key={empresa.id}
                  className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold tabular-nums text-brand-700 dark:text-brand-400">
                        ERP {empresa.codigoErp}
                      </p>
                      <p className="truncate font-semibold text-slate-900 dark:text-slate-100">
                        {empresa.razaoSocial}
                      </p>
                      <p className="mt-0.5 text-xs tabular-nums text-slate-500 dark:text-slate-400">
                        {empresa.cnpj ? formatCnpj(empresa.cnpj) : 'CNPJ não informado'}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        empresa.ativa
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                      }`}
                    >
                      {empresa.ativa ? 'Ativa' : 'Inativa'}
                    </span>
                  </div>

                  <div className="mt-3 flex gap-2">
                    <button
                      type="button"
                      onClick={() => handleOpenEdit(empresa)}
                      className="inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-700 dark:border-slate-700 dark:text-slate-200"
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Editar</span>
                    </button>
                    <button
                      type="button"
                      disabled={isLastActive || statusMutation.isPending}
                      onClick={() =>
                        statusMutation.mutate({ id: empresa.id, ativa: !empresa.ativa })
                      }
                      className={`inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-lg border px-3 text-xs font-medium disabled:opacity-40 ${
                        empresa.ativa
                          ? 'border-red-200 text-red-700 dark:border-red-900/60 dark:text-red-300'
                          : 'border-emerald-200 text-emerald-700 dark:border-emerald-800 dark:text-emerald-300'
                      }`}
                    >
                      <Power className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{empresa.ativa ? 'Inativar' : 'Ativar'}</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}

      <EmpresaModal
        isOpen={modalOpen}
        empresa={editingEmpresa}
        onClose={() => setModalOpen(false)}
      />
    </div>
  );
}
