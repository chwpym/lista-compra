import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, Package, Plus, Search, Sparkles, Upload, X } from 'lucide-react';
import { ImportarErpModal } from '@/components/ImportarErpModal';
import { Pagination } from '@/components/Pagination';
import { ProdutoModal } from '@/components/ProdutoModal';
import { ProdutosCards } from '@/components/produtos/ProdutosCards';
import { ProdutosTable } from '@/components/produtos/ProdutosTable';
import { SugestoesReposicaoModal } from '@/components/produtos/SugestoesReposicaoModal';
import { useAuth } from '@/contexts/AuthContext';
import { useEmpresa } from '@/contexts/EmpresaContext';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { ApiError, apiFetch } from '@/lib/api';
import type { Produto, ProdutosListResponse } from '@/types/produtos';

export function ProdutosPage() {
  const { user } = useAuth();
  const { empresaAtiva } = useEmpresa();
  const queryClient = useQueryClient();

  const [searchParams, setSearchParams] = useSearchParams();
  const [searchText, setSearchText] = useState('');
  const debouncedSearch = useDebouncedValue(searchText, 300);
  const [startsWith, setStartsWith] = useState(false);
  const onlySemCodigoErp = searchParams.get('semCodigoErp') === 'true';
  const [showInativos, setShowInativos] = useState(false);
  const [page, setPage] = useState(1);

  const [produtoModalOpen, setProdutoModalOpen] = useState(false);
  const [editingProdutoId, setEditingProdutoId] = useState<string | null>(null);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [reposicaoModalOpen, setReposicaoModalOpen] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const isAdmin = user?.perfil === 'ADMIN';

  const produtosQuery = useQuery({
    queryKey: [
      'produtos',
      { q: debouncedSearch, startsWith, semCodigoErp: onlySemCodigoErp, showInativos, page },
    ],
    queryFn: async () => {
      const params = new URLSearchParams({
        page: String(page),
        pageSize: '25',
        ativo: showInativos ? 'all' : 'true',
        modoBusca: startsWith ? 'startsWith' : 'contains',
      });
      if (debouncedSearch.trim()) params.set('q', debouncedSearch.trim());
      if (onlySemCodigoErp) params.set('semCodigoErp', 'true');
      return apiFetch<ProdutosListResponse>(`/api/produtos?${params.toString()}`);
    },
    placeholderData: keepPreviousData,
  });

  const statusMutation = useMutation({
    mutationFn: async ({ id, ativo }: { id: string; ativo: boolean }) =>
      apiFetch<{ produto: Produto }>(`/api/produtos/${id}/status`, {
        method: 'PATCH',
        body: { ativo },
      }),
    onSuccess: () => {
      setActionError(null);
      void queryClient.invalidateQueries({ queryKey: ['produtos'] });
    },
    onError: (error) => {
      setActionError(
        error instanceof ApiError
          ? error.message
          : 'Não foi possível alterar o status do produto.',
      );
    },
  });

  const items = produtosQuery.data?.items ?? [];
  const pagination = produtosQuery.data?.pagination ?? { page, pageSize: 25, total: 0, totalPages: 1 };

  const openCreateModal = () => {
    setEditingProdutoId(null);
    setProdutoModalOpen(true);
  };

  const openEditModal = (id: string) => {
    setEditingProdutoId(id);
    setProdutoModalOpen(true);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
            Catálogo de Produtos
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Peças integradas a ERP externo, peças avulsas e vínculos de códigos por fornecedor.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setReposicaoModalOpen(true)}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3.5 text-sm font-semibold text-amber-900 shadow-xs transition hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-300 dark:hover:bg-amber-950/80"
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            <span>Sugestões de Reposição</span>
          </button>

          {isAdmin && (
            <button
              type="button"
              onClick={() => setImportModalOpen(true)}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 shadow-xs transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
            >
              <Upload className="h-4 w-4 text-brand-600 dark:text-brand-400" aria-hidden="true" />
              <span>Importar TXT (ERP)</span>
            </button>
          )}

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-brand-600 px-4 text-sm font-semibold text-brand-fg shadow-xs transition hover:bg-brand-700 dark:hover:bg-brand-500"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Novo Produto</span>
          </button>
        </div>
      </div>

      <section
        aria-label="Filtros do catálogo de produtos"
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
              placeholder="Buscar por Código ERP, fabricante, código fornecedor, EAN, marca, descrição ou veículo..."
              aria-label="Buscar produtos"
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

            <button
              type="button"
              onClick={() => {
                const next = new URLSearchParams(searchParams);
                if (onlySemCodigoErp) next.delete('semCodigoErp');
                else next.set('semCodigoErp', 'true');
                setSearchParams(next, { replace: true });
                setPage(1);
              }}
              aria-pressed={onlySemCodigoErp}
              className={`inline-flex min-h-10 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition ${
                onlySemCodigoErp
                  ? 'border-orange-400 bg-orange-100 text-orange-900 shadow-xs dark:border-orange-700 dark:bg-orange-950/70 dark:text-orange-200'
                  : 'border-orange-200 bg-orange-50/70 text-orange-800 hover:bg-orange-100/70 dark:border-orange-900/70 dark:bg-orange-950/30 dark:text-orange-300 dark:hover:bg-orange-950/50'
              }`}
            >
              <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sem código ERP</span>
            </button>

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

      {produtosQuery.isError && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700 dark:border-red-900/70 dark:bg-red-950/60 dark:text-red-300"
        >
          {produtosQuery.error instanceof ApiError
            ? produtosQuery.error.message
            : 'Erro ao carregar catálogo de produtos.'}
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
        {produtosQuery.isLoading ? (
          <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
            Carregando produtos...
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 p-10 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500">
              <Package className="h-6 w-6" aria-hidden="true" />
            </div>
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
              Nenhum produto encontrado
            </p>
            <p className="max-w-md text-xs text-slate-500 dark:text-slate-400">
              Ajuste os filtros de busca, importe o relatório TXT do ERP ou cadastre uma nova peça
              manualmente.
            </p>
          </div>
        ) : (
          <>
            <ProdutosTable
              items={items}
              isUpdatingStatus={statusMutation.isPending}
              onEdit={openEditModal}
              onToggleStatus={(id, ativo) => statusMutation.mutate({ id, ativo })}
            />
            <ProdutosCards
              items={items}
              isUpdatingStatus={statusMutation.isPending}
              onEdit={openEditModal}
              onToggleStatus={(id, ativo) => statusMutation.mutate({ id, ativo })}
            />
            <Pagination
              pagination={pagination}
              onPageChange={setPage}
              isLoading={produtosQuery.isFetching}
            />
          </>
        )}
      </div>

      <ProdutoModal
        isOpen={produtoModalOpen}
        produtoId={editingProdutoId}
        onClose={() => setProdutoModalOpen(false)}
        onCreated={(created) => setEditingProdutoId(created.id)}
      />

      {isAdmin && (
        <ImportarErpModal
          isOpen={importModalOpen}
          onClose={() => setImportModalOpen(false)}
        />
      )}

      <SugestoesReposicaoModal
        isOpen={reposicaoModalOpen}
        empresaId={empresaAtiva?.id ?? ''}
        onClose={() => setReposicaoModalOpen(false)}
      />
    </div>
  );
}
