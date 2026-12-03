import { useState } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  Edit3,
  Package,
  Plus,
  Power,
  Search,
  Upload,
  X,
} from 'lucide-react';
import { ImportarErpModal } from '@/components/ImportarErpModal';
import { Pagination } from '@/components/Pagination';
import { ProdutoModal } from '@/components/ProdutoModal';
import { useAuth } from '@/contexts/AuthContext';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { ApiError, apiFetch } from '@/lib/api';
import { formatDecimalBr } from '@/lib/formatters';
import type { Produto, ProdutosListResponse } from '@/types/produtos';

export function ProdutosPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [searchText, setSearchText] = useState('');
  const debouncedSearch = useDebouncedValue(searchText, 300);
  const [onlySemCodigoErp, setOnlySemCodigoErp] = useState(false);
  const [showInativos, setShowInativos] = useState(false);
  const [page, setPage] = useState(1);

  const [produtoModalOpen, setProdutoModalOpen] = useState(false);
  const [editingProdutoId, setEditingProdutoId] = useState<string | null>(null);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const isAdmin = user?.perfil === 'ADMIN';

  const produtosQuery = useQuery({
    queryKey: [
      'produtos',
      { q: debouncedSearch, semCodigoErp: onlySemCodigoErp, showInativos, page },
    ],
    queryFn: async () => {
      const params = new URLSearchParams({
        page: String(page),
        pageSize: '25',
        ativo: showInativos ? 'all' : 'true',
      });
      if (debouncedSearch.trim()) {
        params.set('q', debouncedSearch.trim());
      }
      if (onlySemCodigoErp) {
        params.set('semCodigoErp', 'true');
      }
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
  const pagination = produtosQuery.data?.pagination ?? {
    page,
    pageSize: 25,
    total: 0,
    totalPages: 1,
  };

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
          <h2 className="text-xl font-bold text-slate-900">Catálogo de Produtos</h2>
          <p className="text-sm text-slate-500">
            Peças integradas a ERP externo, peças avulsas e vínculos de códigos por fornecedor.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isAdmin && (
            <button
              type="button"
              onClick={() => setImportModalOpen(true)}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 shadow-xs transition hover:bg-slate-50"
            >
              <Upload className="h-4 w-4 text-amber-600" aria-hidden="true" />
              <span>Importar TXT (ERP)</span>
            </button>
          )}

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-amber-500 px-4 text-sm font-semibold text-slate-950 shadow-xs transition hover:bg-amber-400"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Novo Produto</span>
          </button>
        </div>
      </div>

      {/* Barra de busca e filtros */}
      <section
        aria-label="Filtros do catálogo de produtos"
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
              placeholder="Buscar por Código ERP, fabricante, código fornecedor, EAN, marca, descrição ou veículo..."
              aria-label="Buscar produtos"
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
            <button
              type="button"
              onClick={() => {
                setOnlySemCodigoErp((prev) => !prev);
                setPage(1);
              }}
              aria-pressed={onlySemCodigoErp}
              className={`inline-flex min-h-10 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition ${
                onlySemCodigoErp
                  ? 'border-orange-400 bg-orange-100 text-orange-900 shadow-xs'
                  : 'border-orange-200 bg-orange-50/70 text-orange-800 hover:bg-orange-100/70'
              }`}
            >
              <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sem código ERP</span>
            </button>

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

      {produtosQuery.isError && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700"
        >
          {produtosQuery.error instanceof ApiError
            ? produtosQuery.error.message
            : 'Erro ao carregar catálogo de produtos.'}
        </div>
      )}

      {/* Listagem */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        {produtosQuery.isLoading ? (
          <div className="p-8 text-center text-sm text-slate-500">
            Carregando produtos...
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 p-10 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
              <Package className="h-6 w-6" aria-hidden="true" />
            </div>
            <p className="text-sm font-semibold text-slate-800">
              Nenhum produto encontrado
            </p>
            <p className="max-w-md text-xs text-slate-500">
              Ajuste os filtros de busca, importe o relatório TXT do ERP ou cadastre uma nova peça
              manualmente.
            </p>
          </div>
        ) : (
          <>
            {/* Desktop table */}
            <div
              tabIndex={0}
              role="region"
              aria-label="Tabela de produtos"
              className="hidden overflow-x-auto md:block"
            >
              <table className="w-full border-collapse text-left text-sm">
                <thead className="sticky top-0 border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600">
                  <tr>
                    <th className="px-4 py-3">Código ERP</th>
                    <th className="px-4 py-3">Marca</th>
                    <th className="px-4 py-3">Descrição / Aplicação</th>
                    <th className="px-4 py-3 text-center">UN</th>
                    <th className="px-4 py-3 text-right">Estoque ERP</th>
                    <th className="px-4 py-3 text-center">Fornecedores</th>
                    <th className="px-4 py-3 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items.map((produto) => {
                    const fornecedoresCount = produto._count?.fornecedores ?? 0;
                    return (
                      <tr
                        key={produto.id}
                        className={`transition hover:bg-slate-50/80 ${
                          !produto.ativo ? 'bg-slate-50/60 opacity-70' : ''
                        }`}
                      >
                        <td className="whitespace-nowrap px-4 py-3">
                          {produto.codigoErp ? (
                            <span className="font-mono text-xs font-semibold text-slate-900">
                              {produto.codigoErp}
                            </span>
                          ) : (
                            <span className="inline-flex items-center rounded-md border border-orange-200 bg-orange-100 px-2 py-0.5 text-xs font-semibold text-orange-800">
                              Sem ERP
                            </span>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-xs font-semibold text-slate-700">
                          {produto.marca || '—'}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <p className="font-semibold text-slate-900">{produto.descricao}</p>
                            {!produto.ativo && (
                              <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-700">
                                Inativo
                              </span>
                            )}
                          </div>
                          {(produto.aplicacao || produto.codigoFabricante) && (
                            <p className="mt-0.5 text-xs text-slate-500">
                              {produto.aplicacao}
                              {produto.aplicacao && produto.codigoFabricante ? ' • ' : ''}
                              {produto.codigoFabricante
                                ? `Fab.: ${produto.codigoFabricante}`
                                : ''}
                            </p>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-center font-mono text-xs text-slate-700">
                          {produto.unidade}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right font-mono text-xs font-semibold text-slate-800">
                          {formatDecimalBr(produto.estoqueErp, 3)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-center">
                          <button
                            type="button"
                            onClick={() => openEditModal(produto.id)}
                            title="Gerenciar códigos por fornecedor"
                            className={`inline-flex min-h-7 min-w-8 items-center justify-center rounded-full px-2.5 text-xs font-bold transition ${
                              fornecedoresCount > 0
                                ? 'bg-amber-100 text-amber-900 hover:bg-amber-200'
                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            }`}
                          >
                            {fornecedoresCount}
                          </button>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditModal(produto.id)}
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
                                  id: produto.id,
                                  ativo: !produto.ativo,
                                })
                              }
                              aria-label={
                                produto.ativo ? 'Inativar produto' : 'Ativar produto'
                              }
                              title={produto.ativo ? 'Inativar' : 'Ativar'}
                              className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border transition ${
                                produto.ativo
                                  ? 'border-slate-200 bg-white text-slate-500 hover:border-red-200 hover:bg-red-50 hover:text-red-700'
                                  : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                              }`}
                            >
                              <Power className="h-3.5 w-3.5" aria-hidden="true" />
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
              {items.map((produto) => {
                const fornecedoresCount = produto._count?.fornecedores ?? 0;
                return (
                  <li
                    key={produto.id}
                    className={`space-y-2.5 p-4 ${!produto.ativo ? 'bg-slate-50 opacity-75' : ''}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {produto.codigoErp ? (
                          <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs font-bold text-slate-800">
                            {produto.codigoErp}
                          </span>
                        ) : (
                          <span className="rounded border border-orange-200 bg-orange-100 px-2 py-0.5 text-xs font-semibold text-orange-800">
                            Sem ERP
                          </span>
                        )}
                        {produto.marca && (
                          <span className="rounded border border-slate-200 bg-white px-2 py-0.5 text-xs font-semibold text-slate-700">
                            {produto.marca}
                          </span>
                        )}
                      </div>

                      <span className="shrink-0 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-900">
                        {fornecedoresCount} forn.
                      </span>
                    </div>

                    <div>
                      <p className="font-semibold text-slate-900">{produto.descricao}</p>
                      {produto.aplicacao && (
                        <p className="text-xs text-slate-500">{produto.aplicacao}</p>
                      )}
                    </div>

                    <div className="flex items-center justify-between text-xs text-slate-600">
                      <span>
                        UN: <strong className="text-slate-800">{produto.unidade}</strong>
                      </span>
                      <span>
                        Estoque ERP:{' '}
                        <strong className="font-mono text-slate-900">
                          {formatDecimalBr(produto.estoqueErp, 3)}
                        </strong>
                      </span>
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => openEditModal(produto.id)}
                        className="inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700"
                      >
                        <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Editar / Fornecedores</span>
                      </button>
                      <button
                        type="button"
                        disabled={statusMutation.isPending}
                        onClick={() =>
                          statusMutation.mutate({
                            id: produto.id,
                            ativo: !produto.ativo,
                          })
                        }
                        className={`inline-flex min-h-10 items-center justify-center gap-1 rounded-lg border px-3 text-xs font-semibold ${
                          produto.ativo
                            ? 'border-slate-300 bg-white text-slate-700'
                            : 'border-emerald-200 bg-emerald-50 text-emerald-800'
                        }`}
                      >
                        <Power className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{produto.ativo ? 'Inativar' : 'Ativar'}</span>
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>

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
        onCreated={(created) => {
          setEditingProdutoId(created.id);
        }}
      />

      {isAdmin && (
        <ImportarErpModal
          isOpen={importModalOpen}
          onClose={() => setImportModalOpen(false)}
        />
      )}
    </div>
  );
}
