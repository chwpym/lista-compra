import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { ClipboardList, Search, ShoppingCart, X } from 'lucide-react';
import {
  FornecedorAutocomplete,
  type SelectedFornecedor,
} from '@/components/FornecedorAutocomplete';
import { Pagination } from '@/components/Pagination';
import { PedidosCards } from '@/components/pedidos/PedidosCards';
import { PedidosTable } from '@/components/pedidos/PedidosTable';
import { useEmpresa } from '@/contexts/EmpresaContext';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { ApiError, apiFetch } from '@/lib/api';
import type { PedidosListResponse, StatusPedidoFilter } from '@/types/pedidos';

const STATUS_TABS: Array<{ key: StatusPedidoFilter; label: string }> = [
  { key: 'TODOS', label: 'Todos' },
  { key: 'ABERTO', label: 'Aberto' },
  { key: 'PARCIAL', label: 'Parcial' },
  { key: 'CONCLUIDO', label: 'Concluído' },
  { key: 'CANCELADO', label: 'Cancelado' },
];

export function PedidosPage() {
  const { empresaAtiva } = useEmpresa();
  const empresaId = empresaAtiva?.id ?? '';

  const [statusFilter, setStatusFilter] = useState<StatusPedidoFilter>('TODOS');
  const [searchText, setSearchText] = useState('');
  const debouncedSearch = useDebouncedValue(searchText, 250);
  const [fornecedorFilter, setFornecedorFilter] = useState<SelectedFornecedor | null>(null);
  const [page, setPage] = useState(1);

  useEffect(() => {
    setPage(1);
  }, [empresaId]);

  const pedidosQuery = useQuery({
    queryKey: [
      'pedidos',
      {
        empresaId,
        status: statusFilter,
        fornecedorId: fornecedorFilter?.id ?? '',
        q: debouncedSearch,
        page,
      },
    ],
    queryFn: async () => {
      const params = new URLSearchParams({
        empresaId,
        page: String(page),
        pageSize: '20',
        status: statusFilter,
      });
      if (fornecedorFilter) params.set('fornecedorId', fornecedorFilter.id);
      if (debouncedSearch.trim()) params.set('q', debouncedSearch.trim());
      return apiFetch<PedidosListResponse>(`/api/pedidos?${params.toString()}`);
    },
    enabled: Boolean(empresaId),
    placeholderData: keepPreviousData,
  });

  const items = pedidosQuery.data?.items ?? [];
  const pagination = pedidosQuery.data?.pagination ?? { page, pageSize: 20, total: 0, totalPages: 1 };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
            Pedidos de Compra
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Acompanhe pedidos emitidos por fornecedor, progresso de recebimento e detalhes
            dos itens.
          </p>
        </div>

        <Link
          to="/lista"
          className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-lg bg-brand-600 px-4 text-sm font-semibold text-brand-fg shadow-xs transition hover:bg-brand-700 dark:hover:bg-brand-500"
        >
          <ClipboardList className="h-4 w-4" aria-hidden="true" />
          <span>Ir para Lista a Comprar</span>
        </Link>
      </div>

      <section
        aria-label="Filtros de pedidos"
        className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900"
      >
        <div
          role="tablist"
          aria-label="Filtrar pedidos por status"
          className="flex flex-nowrap items-center overflow-x-auto border-b border-slate-200 px-2 pt-1 dark:border-slate-800"
        >
          {STATUS_TABS.map((tab) => {
            const isSelected = statusFilter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => {
                  setStatusFilter(tab.key);
                  setPage(1);
                }}
                className={`AppTabs-tab shrink-0 px-3.5 py-3 text-sm font-semibold whitespace-nowrap transition ${
                  isSelected
                    ? 'text-brand-700 dark:text-brand-400'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="grid gap-3 p-3.5 sm:grid-cols-2 lg:grid-cols-12">
          <div className="relative lg:col-span-7">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchText}
              onChange={(e) => {
                setSearchText(e.target.value);
                setPage(1);
              }}
              placeholder="Buscar por nº do pedido (ex.: 15), fornecedor ou observação..."
              aria-label="Buscar pedidos"
              className="min-h-10 w-full rounded-lg border border-slate-300 bg-white pr-9 pl-9 text-sm text-slate-900 placeholder:text-slate-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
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

          <div className="lg:col-span-5">
            <FornecedorAutocomplete
              value={fornecedorFilter}
              onSelect={(f) => {
                setFornecedorFilter(f);
                setPage(1);
              }}
              placeholder="Filtrar por fornecedor..."
            />
          </div>
        </div>
      </section>

      {pedidosQuery.isError && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700 dark:border-red-900/70 dark:bg-red-950/60 dark:text-red-300"
        >
          {pedidosQuery.error instanceof ApiError
            ? pedidosQuery.error.message
            : 'Erro ao carregar pedidos.'}
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
        {pedidosQuery.isLoading ? (
          <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
            Carregando pedidos...
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 p-10 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500">
              <ShoppingCart className="h-6 w-6" aria-hidden="true" />
            </div>
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
              Nenhum pedido encontrado
            </p>
            <p className="max-w-md text-xs text-slate-500 dark:text-slate-400">
              Selecione itens na Lista a Comprar para gerar um novo pedido para fornecedor ou
              ajuste os filtros acima.
            </p>
          </div>
        ) : (
          <>
            <PedidosTable items={items} />
            <PedidosCards items={items} />
            <Pagination
              pagination={pagination}
              onPageChange={setPage}
              isLoading={pedidosQuery.isFetching}
            />
          </>
        )}
      </div>
    </div>
  );
}
