import { useEffect, useState, type FormEvent } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Package, Plus, Search } from 'lucide-react';
import { ModalDialog } from '@/components/ModalDialog';
import { Pagination } from '@/components/Pagination';
import { ProdutoModal } from '@/components/ProdutoModal';
import {
  SelecionarProdutosLista,
  type SelectedProdutoDraft,
} from '@/components/lista-compra/SelecionarProdutosLista';
import { ApiError, apiFetch } from '@/lib/api';
import { buildLoteListaPayload } from '@/lib/gerar-pedido-payload';
import type {
  CreateListaCompraLotePayload,
  CreateListaCompraLoteResponse,
} from '@/types/lista-compra';
import type { Produto, ProdutosListResponse } from '@/types/produtos';

interface SelecionarProdutosModalProps {
  isOpen: boolean;
  empresaId: string;
  onClose: () => void;
  onAdded: (totalAdicionados: number) => void;
}

export function SelecionarProdutosModal({
  isOpen,
  empresaId,
  onClose,
  onAdded,
}: SelecionarProdutosModalProps) {
  const queryClient = useQueryClient();

  const [inputText, setInputText] = useState('');
  const [startsWithInput, setStartsWithInput] = useState(false);
  const [appliedSearch, setAppliedSearch] = useState<{ q: string; startsWith: boolean } | null>(null);
  const [page, setPage] = useState(1);
  const [selectedMap, setSelectedMap] = useState<Record<string, SelectedProdutoDraft>>({});
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [novoProdutoOpen, setNovoProdutoOpen] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setInputText('');
    setStartsWithInput(false);
    setAppliedSearch(null);
    setPage(1);
    setSelectedMap({});
    setErrorMsg(null);
    setNovoProdutoOpen(false);
  }, [isOpen, empresaId]);

  const produtosQuery = useQuery({
    queryKey: ['produtos-selecao-modal', appliedSearch, page],
    queryFn: async () => {
      const params = new URLSearchParams({
        ativo: 'true',
        page: String(page),
        pageSize: '20',
        modoBusca: appliedSearch?.startsWith ? 'startsWith' : 'contains',
      });
      if (appliedSearch?.q) params.set('q', appliedSearch.q);
      return apiFetch<ProdutosListResponse>(`/api/produtos?${params.toString()}`);
    },
    enabled: isOpen && appliedSearch !== null,
    placeholderData: keepPreviousData,
  });

  const loteMutation = useMutation({
    mutationFn: (payload: CreateListaCompraLotePayload) =>
      apiFetch<CreateListaCompraLoteResponse>('/api/lista-compra/lote', {
        method: 'POST',
        body: payload,
      }),
    onSuccess: (res) => {
      void queryClient.invalidateQueries({ queryKey: ['lista-compra'] });
      void queryClient.invalidateQueries({ queryKey: ['lista-compra-resumo'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      onAdded(res.totalAdicionados);
      onClose();
    },
    onError: (error) => {
      setErrorMsg(
        error instanceof ApiError
          ? error.message
          : 'Não foi possível adicionar os itens selecionados à lista.',
      );
    },
  });

  const handleSearchSubmit = (event: FormEvent) => {
    event.preventDefault();
    setErrorMsg(null);
    setAppliedSearch({ q: inputText.trim(), startsWith: startsWithInput });
    setPage(1);
  };

  const toggleProduto = (produto: Produto) => {
    setErrorMsg(null);
    setSelectedMap((prev) => {
      const next = { ...prev };
      if (next[produto.id]) delete next[produto.id];
      else next[produto.id] = { produto, quantidade: '', urgente: false, observacao: '' };
      return next;
    });
  };

  const updateDraft = (
    produtoId: string,
    patch: Partial<Pick<SelectedProdutoDraft, 'quantidade' | 'urgente' | 'observacao'>>,
  ) => {
    setSelectedMap((prev) => {
      const current = prev[produtoId];
      if (!current) return prev;
      return { ...prev, [produtoId]: { ...current, ...patch } };
    });
  };

  const selectedList = Object.values(selectedMap);

  const handleConfirmAdd = () => {
    if (!empresaId || selectedList.length === 0) return;
    const built = buildLoteListaPayload(empresaId, selectedList);
    if (built.error || !built.itens) {
      setErrorMsg(built.error ?? 'Dados inválidos.');
      return;
    }
    setErrorMsg(null);
    loteMutation.mutate({ empresaId, itens: built.itens });
  };

  const items = produtosQuery.data?.items ?? [];
  const pagination = produtosQuery.data?.pagination ?? { page, pageSize: 20, total: 0, totalPages: 1 };

  return (
    <>
      <ModalDialog
        isOpen={isOpen}
        onClose={onClose}
        title="Buscar Peças no Catálogo"
        subtitle="Digite o termo e clique em Buscar (ou pressione Enter). Marque várias peças mesmo entre buscas diferentes."
        size="xl"
        footer={
          <div className="flex w-full flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-xs font-bold text-slate-700 tabular-nums dark:text-slate-200">
                {selectedList.length} peça(s) selecionada(s)
              </span>
              <button
                type="button"
                onClick={() => setNovoProdutoOpen(true)}
                className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-800 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
              >
                <Plus className="h-3.5 w-3.5 text-brand-600 dark:text-brand-400" aria-hidden="true" />
                <span>Novo Produto</span>
              </button>
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="min-h-10 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={!empresaId || selectedList.length === 0 || loteMutation.isPending}
                onClick={handleConfirmAdd}
                className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-brand-600 px-5 text-sm font-semibold text-brand-fg shadow-xs transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-50 dark:hover:bg-brand-500"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>
                  {loteMutation.isPending
                    ? 'Adicionando...'
                    : `Adicionar ${selectedList.length} ${selectedList.length === 1 ? 'item' : 'itens'} à Lista`}
                </span>
              </button>
            </div>
          </div>
        }
      >
        <div className="space-y-4">
          <form onSubmit={handleSearchSubmit} className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500"
                aria-hidden="true"
              />
              <input
                type="search"
                autoFocus
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder="Código ERP, fabricante, EAN, marca, descrição ou veículo..."
                aria-label="Pesquisar produto no catálogo"
                className="min-h-11 w-full rounded-lg border border-slate-300 bg-white pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
              />
            </div>
            <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-700 select-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
              <input
                type="checkbox"
                checked={startsWithInput}
                onChange={(e) => setStartsWithInput(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 accent-brand-600"
              />
              <span>Começa com</span>
            </label>
            <button
              type="submit"
              disabled={produtosQuery.isFetching}
              className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
              <span>Buscar</span>
            </button>
          </form>

          {errorMsg && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700 dark:border-red-900/70 dark:bg-red-950/60 dark:text-red-300"
            >
              {errorMsg}
            </div>
          )}

          <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800">
            {appliedSearch === null ? (
              <div className="flex flex-col items-center justify-center gap-2 p-10 text-center">
                <Search className="h-7 w-7 text-slate-400 dark:text-slate-500" aria-hidden="true" />
                <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                  Pesquisa sob demanda
                </p>
                <p className="max-w-md text-xs text-slate-500 dark:text-slate-400">
                  Informe o nome ou código da peça e clique em <strong>Buscar</strong> (ou pressione{' '}
                  <strong>Enter</strong>) para listar resultados.
                </p>
              </div>
            ) : produtosQuery.isLoading ? (
              <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                Buscando peças no catálogo...
              </div>
            ) : items.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 p-10 text-center">
                <Package className="h-7 w-7 text-slate-400 dark:text-slate-500" aria-hidden="true" />
                <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                  Nenhuma peça encontrada
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Tente outro termo ou cadastre uma nova peça usando o botão &quot;Novo Produto&quot;.
                </p>
              </div>
            ) : (
              <>
                <SelecionarProdutosLista
                  items={items}
                  selectedMap={selectedMap}
                  onToggleProduto={toggleProduto}
                  onUpdateDraft={updateDraft}
                />
                <Pagination
                  pagination={pagination}
                  onPageChange={setPage}
                  isLoading={produtosQuery.isFetching}
                />
              </>
            )}
          </div>
        </div>
      </ModalDialog>

      <ProdutoModal
        isOpen={novoProdutoOpen}
        produtoId={null}
        autoCloseOnCreate
        onClose={() => setNovoProdutoOpen(false)}
        onCreated={(created) => {
          setSelectedMap((prev) => ({
            ...prev,
            [created.id]: { produto: created, quantidade: '', urgente: false, observacao: '' },
          }));
          void queryClient.invalidateQueries({ queryKey: ['produtos-selecao-modal'] });
        }}
      />
    </>
  );
}
