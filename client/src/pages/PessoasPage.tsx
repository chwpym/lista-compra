import { useState } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Building2, Edit3, Plus, Power, Search, X } from 'lucide-react';
import { Pagination } from '@/components/Pagination';
import { PessoaModal } from '@/components/PessoaModal';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { ApiError, apiFetch } from '@/lib/api';
import { formatDocumento } from '@/lib/formatters';
import type { PapelPessoa, Pessoa, PessoasListResponse } from '@/types/pessoas';

type PapelFilter = 'TODOS' | PapelPessoa;

const PAPEL_FILTERS: Array<{ value: PapelFilter; label: string }> = [
  { value: 'TODOS', label: 'Todos' },
  { value: 'FORNECEDOR', label: 'Fornecedor' },
  { value: 'CLIENTE', label: 'Cliente' },
  { value: 'AMBOS', label: 'Ambos' },
];

const PAPEL_BADGE: Record<PapelPessoa, { label: string; className: string }> = {
  FORNECEDOR: {
    label: 'Fornecedor',
    className: 'bg-amber-100 text-amber-900 border-amber-200',
  },
  CLIENTE: {
    label: 'Cliente',
    className: 'bg-sky-100 text-sky-900 border-sky-200',
  },
  AMBOS: {
    label: 'Ambos',
    className: 'bg-indigo-100 text-indigo-900 border-indigo-200',
  },
};

export function PessoasPage() {
  const queryClient = useQueryClient();

  const [searchText, setSearchText] = useState('');
  const debouncedSearch = useDebouncedValue(searchText, 300);
  const [papelFilter, setPapelFilter] = useState<PapelFilter>('TODOS');
  const [showInativos, setShowInativos] = useState(false);
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [selectedPessoa, setSelectedPessoa] = useState<Pessoa | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const queryKey = [
    'pessoas',
    { q: debouncedSearch, papel: papelFilter, showInativos, page },
  ] as const;

  const pessoasQuery = useQuery({
    queryKey,
    queryFn: async () => {
      const params = new URLSearchParams({
        page: String(page),
        pageSize: '20',
        ativo: showInativos ? 'all' : 'true',
      });
      if (debouncedSearch.trim()) {
        params.set('q', debouncedSearch.trim());
      }
      if (papelFilter !== 'TODOS') {
        params.set('papel', papelFilter);
      }
      return apiFetch<PessoasListResponse>(`/api/pessoas?${params.toString()}`);
    },
    placeholderData: keepPreviousData,
  });

  const statusMutation = useMutation({
    mutationFn: async ({ id, ativo }: { id: string; ativo: boolean }) =>
      apiFetch<{ pessoa: Pessoa }>(`/api/pessoas/${id}/status`, {
        method: 'PATCH',
        body: { ativo },
      }),
    onSuccess: () => {
      setActionError(null);
      void queryClient.invalidateQueries({ queryKey: ['pessoas'] });
    },
    onError: (error) => {
      setActionError(
        error instanceof ApiError
          ? error.message
          : 'Não foi possível alterar o status do cadastro.',
      );
    },
  });

  const items = pessoasQuery.data?.items ?? [];
  const pagination = pessoasQuery.data?.pagination ?? {
    page,
    pageSize: 20,
    total: 0,
    totalPages: 1,
  };

  const openCreateModal = () => {
    setSelectedPessoa(null);
    setModalOpen(true);
  };

  const openEditModal = (pessoa: Pessoa) => {
    setSelectedPessoa(pessoa);
    setModalOpen(true);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Fornecedores e Pessoas</h2>
          <p className="text-sm text-slate-500">
            Cadastro unificado de fornecedores PJ/PF e clientes com validação de CNPJ/CPF.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-amber-500 px-4 text-sm font-semibold text-slate-950 shadow-xs transition hover:bg-amber-400"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Novo Cadastro</span>
        </button>
      </div>

      {/* Barra de filtros */}
      <section
        aria-label="Filtros de fornecedores e pessoas"
        className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs sm:p-4"
      >
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchText}
              onChange={(event) => {
                setSearchText(event.target.value);
                setPage(1);
              }}
              placeholder="Buscar por Razão Social, Nome Fantasia ou CNPJ/CPF..."
              aria-label="Buscar por Razão Social, Nome Fantasia ou CNPJ/CPF"
              className="min-h-11 w-full rounded-lg border border-slate-300 bg-white pr-9 pl-9 text-sm text-slate-900 placeholder:text-slate-400"
            />
            {searchText && (
              <button
                type="button"
                onClick={() => {
                  setSearchText('');
                  setPage(1);
                }}
                aria-label="Limpar busca"
                className="absolute top-1/2 right-2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1">
              {PAPEL_FILTERS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => {
                    setPapelFilter(option.value);
                    setPage(1);
                  }}
                  aria-pressed={papelFilter === option.value}
                  className={`min-h-8 rounded-md px-3 text-xs font-semibold transition ${
                    papelFilter === option.value
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>

            <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-700 select-none">
              <input
                type="checkbox"
                checked={showInativos}
                onChange={(event) => {
                  setShowInativos(event.target.checked);
                  setPage(1);
                }}
                className="h-4 w-4 rounded border-slate-300 accent-amber-500"
              />
              <span>Mostrar inativos</span>
            </label>
          </div>
        </div>
      </section>

      {actionError && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
        >
          {actionError}
        </div>
      )}

      {pessoasQuery.isError && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700"
        >
          {pessoasQuery.error instanceof ApiError
            ? pessoasQuery.error.message
            : 'Erro ao carregar lista de pessoas.'}
        </div>
      )}

      {/* Listagem */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        {pessoasQuery.isLoading ? (
          <div className="p-8 text-center text-sm text-slate-500">
            Carregando cadastros...
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 p-10 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
              <Building2 className="h-6 w-6" aria-hidden="true" />
            </div>
            <p className="text-sm font-semibold text-slate-800">
              Nenhum cadastro encontrado
            </p>
            <p className="max-w-sm text-xs text-slate-500">
              Ajuste os filtros de busca ou clique em &quot;Novo Cadastro&quot; para adicionar um
              fornecedor ou cliente.
            </p>
          </div>
        ) : (
          <>
            {/* Desktop table */}
            <div
              tabIndex={0}
              role="region"
              aria-label="Lista de fornecedores e pessoas"
              className="hidden overflow-x-auto md:block"
            >
              <table className="w-full border-collapse text-left text-sm">
                <thead className="sticky top-0 border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600">
                  <tr>
                    <th className="px-4 py-3">Razão Social / Fantasia</th>
                    <th className="px-4 py-3">CNPJ / CPF</th>
                    <th className="px-4 py-3">Tipo / Papel</th>
                    <th className="px-4 py-3">Telefone</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items.map((pessoa) => {
                    const papelBadge = PAPEL_BADGE[pessoa.papel];
                    return (
                      <tr
                        key={pessoa.id}
                        className={`transition hover:bg-slate-50/80 ${
                          !pessoa.ativo ? 'bg-slate-50/60 opacity-70' : ''
                        }`}
                      >
                        <td className="px-4 py-3">
                          <p className="font-semibold text-slate-900">{pessoa.razaoSocial}</p>
                          {pessoa.nomeFantasia && (
                            <p className="text-xs text-slate-500">{pessoa.nomeFantasia}</p>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-slate-700">
                          {formatDocumento(pessoa.documento, pessoa.tipo)}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-700">
                              {pessoa.tipo}
                            </span>
                            <span
                              className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold ${papelBadge.className}`}
                            >
                              {papelBadge.label}
                            </span>
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-slate-700">
                          {pessoa.telefone || '—'}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              pessoa.ativo
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-slate-200 text-slate-700'
                            }`}
                          >
                            {pessoa.ativo ? 'Ativo' : 'Inativo'}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditModal(pessoa)}
                              className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
                            >
                              <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Editar</span>
                            </button>
                            <button
                              type="button"
                              disabled={statusMutation.isPending}
                              onClick={() =>
                                statusMutation.mutate({
                                  id: pessoa.id,
                                  ativo: !pessoa.ativo,
                                })
                              }
                              className={`inline-flex min-h-9 items-center gap-1 rounded-lg border px-2.5 text-xs font-semibold transition ${
                                pessoa.ativo
                                  ? 'border-slate-200 bg-white text-slate-600 hover:border-red-200 hover:bg-red-50 hover:text-red-700'
                                  : 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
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

            {/* Mobile cards */}
            <ul className="divide-y divide-slate-200 md:hidden">
              {items.map((pessoa) => {
                const papelBadge = PAPEL_BADGE[pessoa.papel];
                return (
                  <li
                    key={pessoa.id}
                    className={`space-y-3 p-4 ${!pessoa.ativo ? 'bg-slate-50 opacity-75' : ''}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-900">{pessoa.razaoSocial}</p>
                        {pessoa.nomeFantasia && (
                          <p className="text-xs text-slate-500">{pessoa.nomeFantasia}</p>
                        )}
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          pessoa.ativo
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-slate-200 text-slate-700'
                        }`}
                      >
                        {pessoa.ativo ? 'Ativo' : 'Inativo'}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                      <span className="rounded border border-slate-200 bg-slate-100 px-2 py-0.5 font-bold text-slate-700">
                        {pessoa.tipo}
                      </span>
                      <span
                        className={`rounded border px-2 py-0.5 font-semibold ${papelBadge.className}`}
                      >
                        {papelBadge.label}
                      </span>
                      <span className="font-mono text-slate-700">
                        {formatDocumento(pessoa.documento, pessoa.tipo)}
                      </span>
                      {pessoa.telefone && <span>• {pessoa.telefone}</span>}
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => openEditModal(pessoa)}
                        className="inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700"
                      >
                        <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Editar</span>
                      </button>
                      <button
                        type="button"
                        disabled={statusMutation.isPending}
                        onClick={() =>
                          statusMutation.mutate({
                            id: pessoa.id,
                            ativo: !pessoa.ativo,
                          })
                        }
                        className={`inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-lg border px-3 text-xs font-semibold ${
                          pessoa.ativo
                            ? 'border-slate-300 bg-white text-slate-700'
                            : 'border-emerald-200 bg-emerald-50 text-emerald-800'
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

            <Pagination
              pagination={pagination}
              onPageChange={setPage}
              isLoading={pessoasQuery.isFetching}
            />
          </>
        )}
      </div>

      <PessoaModal
        isOpen={modalOpen}
        pessoa={selectedPessoa}
        onClose={() => setModalOpen(false)}
      />
    </div>
  );
}
