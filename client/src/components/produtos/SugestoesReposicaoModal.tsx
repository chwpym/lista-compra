import { useEffect, useState, type FormEvent } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, PackageCheck, Search, Send } from 'lucide-react';
import { ModalDialog } from '@/components/ModalDialog';
import { Pagination } from '@/components/Pagination';
import {
  SugestoesReposicaoTable,
  type SelectedReposicaoDraft,
} from '@/components/produtos/SugestoesReposicaoTable';
import { ApiError, apiFetch } from '@/lib/api';
import type { CreateListaCompraLoteResponse } from '@/types/lista-compra';
import type { SugestaoReposicaoItem, SugestoesReposicaoResponse } from '@/types/produtos';

interface SugestoesReposicaoModalProps {
  isOpen: boolean;
  empresaId: string;
  onClose: () => void;
}

export function SugestoesReposicaoModal({
  isOpen,
  empresaId,
  onClose,
}: SugestoesReposicaoModalProps) {
  const queryClient = useQueryClient();

  const [inputText, setInputText] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [selectedMap, setSelectedMap] = useState<Record<string, SelectedReposicaoDraft>>({});
  const [feedback, setFeedback] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setInputText('');
    setAppliedSearch('');
    setPage(1);
    setSelectedMap({});
    setFeedback(null);
    setActionError(null);
  }, [isOpen, empresaId]);

  const sugestoesQuery = useQuery({
    queryKey: ['sugestoes-reposicao', { empresaId, q: appliedSearch, page }],
    queryFn: async () => {
      const params = new URLSearchParams({
        empresaId,
        page: String(page),
        pageSize: '20',
      });
      if (appliedSearch.trim()) params.set('q', appliedSearch.trim());
      return apiFetch<SugestoesReposicaoResponse>(
        `/api/produtos/sugestoes-reposicao?${params.toString()}`,
      );
    },
    enabled: isOpen && Boolean(empresaId),
    placeholderData: keepPreviousData,
  });

  const sendMutation = useMutation({
    mutationFn: (itens: Array<{ produtoId: string; quantidade: number; urgente: boolean }>) =>
      apiFetch<CreateListaCompraLoteResponse>('/api/lista-compra/lote', {
        method: 'POST',
        body: { empresaId, itens },
      }),
    onSuccess: (res) => {
      setActionError(null);
      setSelectedMap({});
      setFeedback(`${res.totalAdicionados} item(ns) enviado(s) para a Lista a Comprar.`);
      void queryClient.invalidateQueries({ queryKey: ['lista-compra'] });
      void queryClient.invalidateQueries({ queryKey: ['lista-compra-resumo'] });
      void queryClient.invalidateQueries({ queryKey: ['sugestoes-reposicao'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
    onError: (error) => {
      setActionError(
        error instanceof ApiError
          ? error.message
          : 'Não foi possível enviar os itens para a Lista a Comprar.',
      );
    },
  });

  const items = sugestoesQuery.data?.items ?? [];
  const pagination = sugestoesQuery.data?.pagination ?? {
    page,
    pageSize: 20,
    total: 0,
    totalPages: 1,
  };
  const selectedEntries = Object.values(selectedMap);

  const toggleItem = (row: SugestaoReposicaoItem) => {
    const id = row.produto.id;
    setFeedback(null);
    setActionError(null);
    setSelectedMap((prev) => {
      const next = { ...prev };
      if (next[id]) delete next[id];
      else next[id] = { item: row, quantidade: String(row.quantidadeSugerida) };
      return next;
    });
  };

  const updateQty = (produtoId: string, value: string) => {
    setSelectedMap((prev) => {
      const existing = prev[produtoId];
      if (!existing) return prev;
      return { ...prev, [produtoId]: { ...existing, quantidade: value } };
    });
  };

  const handleSearchSubmit = (event: FormEvent) => {
    event.preventDefault();
    setAppliedSearch(inputText.trim());
    setPage(1);
  };

  const handleSendSelected = () => {
    if (!empresaId || selectedEntries.length === 0) return;
    const payloadItens: Array<{ produtoId: string; quantidade: number; urgente: boolean }> = [];

    for (const entry of selectedEntries) {
      const qty = Number(entry.quantidade.replace(',', '.'));
      if (!Number.isFinite(qty) || qty <= 0) {
        setActionError(`Informe uma quantidade válida (> 0) para "${entry.item.produto.descricao}".`);
        return;
      }
      payloadItens.push({ produtoId: entry.item.produto.id, quantidade: qty, urgente: false });
    }

    setActionError(null);
    sendMutation.mutate(payloadItens);
  };

  return (
    <ModalDialog
      isOpen={isOpen}
      onClose={onClose}
      title="Sugestões de Reposição"
      subtitle="Peças ativas com Estoque ERP menor ou igual ao Estoque Mínimo configurado."
      size="xl"
      footer={
        <div className="flex w-full flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <span className="text-xs font-semibold text-slate-600 tabular-nums dark:text-slate-300">
            {selectedEntries.length} peça(s) selecionada(s)
          </span>
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-10 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              Fechar
            </button>
            <button
              type="button"
              disabled={!empresaId || selectedEntries.length === 0 || sendMutation.isPending}
              onClick={handleSendSelected}
              className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-brand-600 px-4 text-sm font-semibold text-brand-fg shadow-xs transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-50 dark:hover:bg-brand-500"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              <span>
                {sendMutation.isPending ? 'Enviando...' : 'Enviar selecionados para Lista a Comprar'}
              </span>
            </button>
          </div>
        </div>
      }
    >
      <div className="space-y-4">
        <form onSubmit={handleSearchSubmit} className="flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500"
              aria-hidden="true"
            />
            <input
              type="search"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Filtrar sugestões por código, marca ou descrição..."
              aria-label="Filtrar sugestões de reposição"
              className="min-h-10 w-full rounded-lg border border-slate-300 bg-white pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
            />
          </div>
          <button
            type="submit"
            className="min-h-10 rounded-lg border border-slate-300 bg-slate-100 px-4 text-sm font-semibold text-slate-800 transition hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
          >
            Filtrar
          </button>
        </form>

        {!empresaId && (
          <div
            role="alert"
            className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-semibold text-amber-800 dark:border-amber-800/70 dark:bg-amber-950/50 dark:text-amber-300"
          >
            Selecione uma empresa ativa no topo do sistema para consultar sugestões de reposição.
          </div>
        )}

        {actionError && (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700 dark:border-red-900/70 dark:bg-red-950/60 dark:text-red-300"
          >
            {actionError}
          </div>
        )}

        {feedback && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-800 dark:border-emerald-800/70 dark:bg-emerald-950/50 dark:text-emerald-300"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{feedback}</span>
          </div>
        )}

        <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800">
          {sugestoesQuery.isLoading ? (
            <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
              Verificando níveis de estoque mínimo...
            </div>
          ) : items.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 p-10 text-center">
              <PackageCheck className="h-7 w-7 text-emerald-500" aria-hidden="true" />
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                Nenhuma peça abaixo do estoque mínimo
              </p>
              <p className="max-w-md text-xs text-slate-500 dark:text-slate-400">
                Configure o campo Estoque Mínimo nos produtos que deseja monitorar para recebê-los
                como sugestão de compra.
              </p>
            </div>
          ) : (
            <>
              <SugestoesReposicaoTable
                items={items}
                selectedMap={selectedMap}
                onToggleItem={toggleItem}
                onUpdateQty={updateQty}
              />
              <Pagination
                pagination={pagination}
                onPageChange={setPage}
                isLoading={sugestoesQuery.isFetching}
              />
            </>
          )}
        </div>
      </div>
    </ModalDialog>
  );
}
