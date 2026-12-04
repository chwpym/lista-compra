import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import {
  ClipboardList,
  Eye,
  Search,
  ShoppingCart,
  X,
} from 'lucide-react';
import {
  FornecedorAutocomplete,
  type SelectedFornecedor,
} from '@/components/FornecedorAutocomplete';
import { Pagination } from '@/components/Pagination';
import { useEmpresa } from '@/contexts/EmpresaContext';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { ApiError, apiFetch } from '@/lib/api';
import {
  formatCurrencyBr,
  formatDateTimeBr,
  formatDecimalBr,
} from '@/lib/formatters';
import type {
  PedidoListItem,
  PedidosListResponse,
  StatusPedido,
  StatusPedidoFilter,
} from '@/types/pedidos';

const STATUS_TABS: Array<{ key: StatusPedidoFilter; label: string }> = [
  { key: 'TODOS', label: 'Todos' },
  { key: 'ABERTO', label: 'Aberto' },
  { key: 'PARCIAL', label: 'Parcial' },
  { key: 'CONCLUIDO', label: 'Concluído' },
  { key: 'CANCELADO', label: 'Cancelado' },
];

export function renderPedidoStatusBadge(status: StatusPedido) {
  switch (status) {
    case 'ABERTO':
      return (
        <span className="inline-flex items-center rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-900">
          Aberto
        </span>
      );
    case 'PARCIAL':
      return (
        <span className="inline-flex items-center rounded-full bg-sky-100 px-2.5 py-0.5 text-[11px] font-bold text-sky-900">
          Parcial
        </span>
      );
    case 'CONCLUIDO':
      return (
        <span className="inline-flex items-center rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-900">
          Concluído
        </span>
      );
    case 'CANCELADO':
      return (
        <span className="inline-flex items-center rounded-full bg-slate-200 px-2.5 py-0.5 text-[11px] font-bold text-slate-700">
          Cancelado
        </span>
      );
  }
}

export function PedidosPage() {
  const { empresaAtiva } = useEmpresa();
  const empresaId = empresaAtiva?.id ?? '';

  const [statusFilter, setStatusFilter] = useState<StatusPedidoFilter>('TODOS');
  const [searchText, setSearchText] = useState('');
  const debouncedSearch = useDebouncedValue(searchText, 250);
  const [fornecedorFilter, setFornecedorFilter] = useState<SelectedFornecedor | null>(
    null,
  );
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
      if (fornecedorFilter) {
        params.set('fornecedorId', fornecedorFilter.id);
      }
      if (debouncedSearch.trim()) {
        params.set('q', debouncedSearch.trim());
      }
      return apiFetch<PedidosListResponse>(`/api/pedidos?${params.toString()}`);
    },
    enabled: Boolean(empresaId),
    placeholderData: keepPreviousData,
  });

  const items = pedidosQuery.data?.items ?? [];
  const pagination = pedidosQuery.data?.pagination ?? {
    page,
    pageSize: 20,
    total: 0,
    totalPages: 1,
  };

  const renderProgress = (pedido: PedidoListItem) => {
    const pct = pedido.resumo.percentualRecebido;
    const isCanceled = pedido.status === 'CANCELADO';
    return (
      <div className="min-w-[140px] space-y-1">
        <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600">
          <span>
            {formatDecimalBr(pedido.resumo.totalQuantidadeRecebida, 2)} /{' '}
            {formatDecimalBr(pedido.resumo.totalQuantidadePedida, 2)}
          </span>
          <span>{pct}%</span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
          <div
            className={`h-full rounded-full transition-all ${
              isCanceled
                ? 'bg-slate-400'
                : pct >= 100
                  ? 'bg-emerald-500'
                  : pct > 0
                    ? 'bg-sky-500'
                    : 'bg-amber-400'
            }`}
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Pedidos de Compra</h2>
          <p className="text-sm text-slate-500">
            Acompanhe pedidos emitidos por fornecedor, progresso de recebimento e detalhes
            dos itens.
          </p>
        </div>

        <Link
          to="/lista"
          className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-lg bg-amber-500 px-4 text-sm font-bold text-slate-950 shadow-xs transition hover:bg-amber-400"
        >
          <ClipboardList className="h-4 w-4" aria-hidden="true" />
          <span>Ir para Lista a Comprar</span>
        </Link>
      </div>

      {/* Filtros */}
      <section
        aria-label="Filtros de pedidos"
        className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs"
      >
        <div
          role="tablist"
          aria-label="Filtrar pedidos por status"
          className="flex flex-nowrap items-center overflow-x-auto border-b border-slate-200 px-2 pt-1"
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
                    ? 'text-slate-900'
                    : 'text-slate-500 hover:text-slate-800'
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
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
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
              className="min-h-10 w-full rounded-lg border border-slate-300 bg-white pr-9 pl-9 text-sm text-slate-900 placeholder:text-slate-400"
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
          className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700"
        >
          {pedidosQuery.error instanceof ApiError
            ? pedidosQuery.error.message
            : 'Erro ao carregar pedidos.'}
        </div>
      )}

      {/* Listagem */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        {pedidosQuery.isLoading ? (
          <div className="p-8 text-center text-sm text-slate-500">
            Carregando pedidos...
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 p-10 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
              <ShoppingCart className="h-6 w-6" aria-hidden="true" />
            </div>
            <p className="text-sm font-semibold text-slate-800">
              Nenhum pedido encontrado
            </p>
            <p className="max-w-md text-xs text-slate-500">
              Selecione itens na Lista a Comprar para gerar um novo pedido para fornecedor ou
              ajuste os filtros acima.
            </p>
          </div>
        ) : (
          <>
            {/* Desktop table */}
            <div
              tabIndex={0}
              role="region"
              aria-label="Tabela de pedidos de compra"
              className="hidden overflow-x-auto md:block"
            >
              <table className="w-full border-collapse text-left text-sm">
                <thead className="sticky top-0 border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600">
                  <tr>
                    <th className="px-4 py-3">Nº Pedido</th>
                    <th className="px-4 py-3">Fornecedor</th>
                    <th className="px-4 py-3 text-center">Qtd. Itens</th>
                    <th className="px-4 py-3">Progresso de Recebimento</th>
                    <th className="px-4 py-3">Criado por / Data</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items.map((pedido) => {
                    const fornecedorLabel =
                      pedido.fornecedor.nomeFantasia || pedido.fornecedor.razaoSocial;
                    return (
                      <tr key={pedido.id} className="transition hover:bg-slate-50/80">
                        <td className="whitespace-nowrap px-4 py-3">
                          <Link
                            to={`/pedidos/${pedido.id}`}
                            className="inline-flex items-center rounded-md bg-slate-900 px-2.5 py-1 font-mono text-xs font-bold text-white hover:bg-slate-700"
                          >
                            #{pedido.numero}
                          </Link>
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-slate-900">{fornecedorLabel}</p>
                          {pedido.fornecedor.nomeFantasia && (
                            <p className="text-xs text-slate-500">
                              {pedido.fornecedor.razaoSocial}
                            </p>
                          )}
                          {pedido.observacao && (
                            <p className="mt-0.5 text-xs text-slate-500">
                              Obs.: {pedido.observacao}
                            </p>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-center">
                          <span className="inline-flex min-w-7 items-center justify-center rounded-full bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-800">
                            {pedido._count.itens}
                          </span>
                          {pedido.resumo.valorTotalEstimado !== null && (
                            <p className="mt-0.5 font-mono text-[11px] text-slate-500">
                              {formatCurrencyBr(pedido.resumo.valorTotalEstimado)}
                            </p>
                          )}
                        </td>
                        <td className="px-4 py-3">{renderProgress(pedido)}</td>
                        <td className="whitespace-nowrap px-4 py-3">
                          <p className="text-xs font-semibold text-slate-800">
                            {pedido.criadoPor.nome}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {formatDateTimeBr(pedido.createdAt)}
                          </p>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">
                          {renderPedidoStatusBadge(pedido.status)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right">
                          <Link
                            to={`/pedidos/${pedido.id}`}
                            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
                          >
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Ver Detalhes</span>
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <ul className="divide-y divide-slate-200 md:hidden">
              {items.map((pedido) => {
                const fornecedorLabel =
                  pedido.fornecedor.nomeFantasia || pedido.fornecedor.razaoSocial;
                return (
                  <li key={pedido.id} className="space-y-3 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="inline-flex items-center rounded bg-slate-900 px-2 py-0.5 font-mono text-xs font-bold text-white">
                          Pedido #{pedido.numero}
                        </span>
                        <p className="mt-1 font-semibold text-slate-900">
                          {fornecedorLabel}
                        </p>
                      </div>
                      {renderPedidoStatusBadge(pedido.status)}
                    </div>

                    {renderProgress(pedido)}

                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                      <span>
                        <strong className="text-slate-900">{pedido._count.itens}</strong>{' '}
                        {pedido._count.itens === 1 ? 'item' : 'itens'}
                        {pedido.resumo.valorTotalEstimado !== null && (
                          <> • {formatCurrencyBr(pedido.resumo.valorTotalEstimado)}</>
                        )}
                      </span>
                      <span>
                        {pedido.criadoPor.nome} • {formatDateTimeBr(pedido.createdAt)}
                      </span>
                    </div>

                    <Link
                      to={`/pedidos/${pedido.id}`}
                      className="inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-800"
                    >
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Ver Detalhes</span>
                    </Link>
                  </li>
                );
              })}
            </ul>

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
