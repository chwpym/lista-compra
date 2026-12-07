import { useState } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Building2, Plus, Search, Upload, X } from 'lucide-react';
import { Pagination } from '@/components/Pagination';
import { PessoaModal } from '@/components/PessoaModal';
import { ImportarPessoasModal } from '@/components/pessoas/ImportarPessoasModal';
import { PessoasCards } from '@/components/pessoas/PessoasCards';
import { PessoasTable } from '@/components/pessoas/PessoasTable';
import { useAuth } from '@/contexts/AuthContext';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { ApiError, apiFetch } from '@/lib/api';
import type { PapelPessoa, Pessoa, PessoasListResponse } from '@/types/pessoas';

type PapelFilter = 'TODOS' | PapelPessoa;

const PAPEL_FILTERS: Array<{ value: PapelFilter; label: string }> = [
  { value: 'TODOS', label: 'Todos' },
  { value: 'FORNECEDOR', label: 'Fornecedor' },
  { value: 'CLIENTE', label: 'Cliente' },
  { value: 'AMBOS', label: 'Ambos' },
];

export function PessoasPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const isAdmin = user?.perfil === 'ADMIN';

  const [searchText, setSearchText] = useState('');
  const debouncedSearch = useDebouncedValue(searchText, 300);
  const [startsWith, setStartsWith] = useState(false);
  const [papelFilter, setPapelFilter] = useState<PapelFilter>('TODOS');
  const [showInativos, setShowInativos] = useState(false);
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [selectedPessoa, setSelectedPessoa] = useState<Pessoa | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const queryKey = [
    'pessoas',
    { q: debouncedSearch, startsWith, papel: papelFilter, showInativos, page },
  ] as const;

  const pessoasQuery = useQuery({
    queryKey,
    queryFn: async () => {
      const params = new URLSearchParams({
        page: String(page),
        pageSize: '20',
        ativo: showInativos ? 'all' : 'true',
        modoBusca: startsWith ? 'startsWith' : 'contains',
      });
      if (debouncedSearch.trim()) params.set('q', debouncedSearch.trim());
      if (papelFilter !== 'TODOS') params.set('papel', papelFilter);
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
  const pagination = pessoasQuery.data?.pagination ?? { page, pageSize: 20, total: 0, totalPages: 1 };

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
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
            Fornecedores e Pessoas
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Cadastro unificado de fornecedores PJ/PF e clientes com validação de CNPJ/CPF.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isAdmin && (
            <button
              type="button"
              onClick={() => setImportModalOpen(true)}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 shadow-xs transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
            >
              <Upload className="h-4 w-4 text-brand-600 dark:text-brand-400" aria-hidden="true" />
              <span>Importar CSV</span>
            </button>
          )}

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-brand-600 px-4 text-sm font-semibold text-brand-fg shadow-xs transition hover:bg-brand-700 dark:hover:bg-brand-500"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Novo Cadastro</span>
          </button>
        </div>
      </div>

      <section
        aria-label="Filtros de fornecedores e pessoas"
        className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-4"
      >
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchText}
              onChange={(event) => {
                setSearchText(event.target.value);
                setPage(1);
              }}
              placeholder="Buscar por Razão Social, Nome Fantasia, Código ERP ou CNPJ/CPF..."
              aria-label="Buscar por Razão Social, Nome Fantasia, Código ERP ou CNPJ/CPF"
              className="min-h-11 w-full rounded-lg border border-slate-300 bg-white pr-9 pl-9 text-sm text-slate-900 placeholder:text-slate-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
            />
            {searchText && (
              <button
                type="button"
                onClick={() => {
                  setSearchText('');
                  setPage(1);
                }}
                aria-label="Limpar busca"
                className="absolute top-1/2 right-2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-700 dark:hover:text-slate-200"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-700 select-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
              <input
                type="checkbox"
                checked={startsWith}
                onChange={(event) => {
                  setStartsWith(event.target.checked);
                  setPage(1);
                }}
                className="h-4 w-4 rounded border-slate-300 accent-brand-600"
              />
              <span>Começa com</span>
            </label>

            <div className="flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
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
                      ? 'bg-white text-brand-700 shadow-xs ring-1 ring-slate-200/80 dark:bg-brand-500/15 dark:text-brand-300 dark:ring-1 dark:ring-brand-500/30'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>

            <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-700 select-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
              <input
                type="checkbox"
                checked={showInativos}
                onChange={(event) => {
                  setShowInativos(event.target.checked);
                  setPage(1);
                }}
                className="h-4 w-4 rounded border-slate-300 accent-brand-600"
              />
              <span>Mostrar inativos</span>
            </label>
          </div>
        </div>
      </section>

      {actionError && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:border-red-900/70 dark:bg-red-950/60 dark:text-red-300"
        >
          {actionError}
        </div>
      )}

      {pessoasQuery.isError && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700 dark:border-red-900/70 dark:bg-red-950/60 dark:text-red-300"
        >
          {pessoasQuery.error instanceof ApiError
            ? pessoasQuery.error.message
            : 'Erro ao carregar lista de pessoas.'}
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
        {pessoasQuery.isLoading ? (
          <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
            Carregando cadastros...
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 p-10 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500">
              <Building2 className="h-6 w-6" aria-hidden="true" />
            </div>
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
              Nenhum cadastro encontrado
            </p>
            <p className="max-w-sm text-xs text-slate-500 dark:text-slate-400">
              Ajuste os filtros de busca ou clique em &quot;Novo Cadastro&quot; para adicionar um
              fornecedor ou cliente.
            </p>
          </div>
        ) : (
          <>
            <PessoasTable
              items={items}
              isUpdatingStatus={statusMutation.isPending}
              onEdit={openEditModal}
              onToggleStatus={(id, ativo) => statusMutation.mutate({ id, ativo })}
            />
            <PessoasCards
              items={items}
              isUpdatingStatus={statusMutation.isPending}
              onEdit={openEditModal}
              onToggleStatus={(id, ativo) => statusMutation.mutate({ id, ativo })}
            />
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

      {isAdmin && (
        <ImportarPessoasModal
          isOpen={importModalOpen}
          onClose={() => setImportModalOpen(false)}
        />
      )}
    </div>
  );
}
