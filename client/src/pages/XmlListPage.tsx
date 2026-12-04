import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FileCode2, Search, X } from 'lucide-react';
import { Pagination } from '@/components/Pagination';
import { XmlListTable } from '@/components/xml/XmlListTable';
import { XmlUploadCard } from '@/components/xml/XmlUploadCard';
import { useEmpresa } from '@/contexts/EmpresaContext';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { ApiError, apiFetch } from '@/lib/api';
import type { StatusXmlFilter, XmlListItem, XmlListResponse } from '@/types/xml';

const STATUS_TABS: Array<{ key: StatusXmlFilter; label: string }> = [
  { key: 'TODOS', label: 'Todos' },
  { key: 'PENDENTE_CONFERENCIA', label: 'Pendente Conferência' },
  { key: 'CONFERIDO', label: 'Conferido' },
];

export function XmlListPage() {
  const queryClient = useQueryClient();
  const { empresaAtiva } = useEmpresa();
  const empresaId = empresaAtiva?.id ?? '';

  const [searchParams, setSearchParams] = useSearchParams();
  const pedidoIdParam = searchParams.get('pedidoId');

  const [statusFilter, setStatusFilter] = useState<StatusXmlFilter>('TODOS');
  const [searchText, setSearchText] = useState('');
  const debouncedSearch = useDebouncedValue(searchText, 250);
  const [page, setPage] = useState(1);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    setPage(1);
  }, [empresaId]);

  const xmlQuery = useQuery({
    queryKey: ['xml', { empresaId, status: statusFilter, q: debouncedSearch, page }],
    queryFn: async () => {
      const params = new URLSearchParams({
        empresaId,
        page: String(page),
        pageSize: '20',
        status: statusFilter,
      });
      if (debouncedSearch.trim()) params.set('q', debouncedSearch.trim());
      return apiFetch<XmlListResponse>(`/api/xml?${params.toString()}`);
    },
    enabled: Boolean(empresaId),
    placeholderData: keepPreviousData,
  });

  const deleteMutation = useMutation({
    mutationFn: (xmlId: string) =>
      apiFetch<{ deleted: boolean }>(
        `/api/xml/${xmlId}?empresaId=${encodeURIComponent(empresaId)}`,
        { method: 'DELETE' },
      ),
    onSuccess: () => {
      setActionError(null);
      void queryClient.invalidateQueries({ queryKey: ['xml'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
    onError: (error) => {
      setActionError(
        error instanceof ApiError
          ? error.message
          : 'Não foi possível excluir a NF-e importada.',
      );
    },
  });

  const handleDelete = (item: XmlListItem) => {
    const ok = window.confirm(
      `Excluir a importação pendente da NF-e ${item.numeroNf} (${item.fornecedor.nomeFantasia || item.fornecedor.razaoSocial})?`,
    );
    if (!ok) return;
    deleteMutation.mutate(item.id);
  };

  const handleClearPedido = () => {
    const next = new URLSearchParams(searchParams);
    next.delete('pedidoId');
    setSearchParams(next, { replace: true });
  };

  const items = xmlQuery.data?.items ?? [];
  const pagination = xmlQuery.data?.pagination ?? {
    page,
    pageSize: 20,
    total: 0,
    totalPages: 1,
  };

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
          Importação de XML (NF-e)
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Importe notas fiscais de fornecedores, faça o De-Para de códigos e confirme o
          recebimento dos pedidos.
        </p>
      </div>

      <XmlUploadCard
        empresaId={empresaId}
        pedidoId={pedidoIdParam}
        onClearPedido={handleClearPedido}
      />

      <section
        aria-label="Filtros de notas fiscais"
        className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900"
      >
        <div
          role="tablist"
          aria-label="Filtrar notas por status"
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
                    ? 'text-slate-900 dark:text-amber-400'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="p-3.5">
          <div className="relative">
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
              placeholder="Buscar por nº da NF-e, chave de acesso, fornecedor ou nº do pedido..."
              aria-label="Buscar notas fiscais"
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
        </div>
      </section>

      {(xmlQuery.isError || actionError) && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700 dark:border-red-900/70 dark:bg-red-950/60 dark:text-red-300"
        >
          {actionError ??
            (xmlQuery.error instanceof ApiError
              ? xmlQuery.error.message
              : 'Erro ao carregar notas fiscais.')}
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
        {xmlQuery.isLoading ? (
          <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
            Carregando notas fiscais...
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 p-10 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500">
              <FileCode2 className="h-6 w-6" aria-hidden="true" />
            </div>
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
              Nenhuma NF-e importada encontrada
            </p>
            <p className="max-w-md text-xs text-slate-500 dark:text-slate-400">
              Envie um arquivo XML acima para iniciar a conferência De-Para ou ajuste os
              filtros.
            </p>
          </div>
        ) : (
          <>
            <XmlListTable
              items={items}
              deletingId={deleteMutation.isPending ? (deleteMutation.variables ?? null) : null}
              onDelete={handleDelete}
            />
            <Pagination
              pagination={pagination}
              onPageChange={setPage}
              isLoading={xmlQuery.isFetching}
            />
          </>
        )}
      </div>
    </div>
  );
}
