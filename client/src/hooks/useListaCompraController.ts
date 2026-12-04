import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { ApiError, apiFetch } from '@/lib/api';
import type {
  CreateListaCompraPayload,
  ListaCompraItem,
  ListaCompraListResponse,
  ListaCompraResumo,
  StatusListaCompraFilter,
} from '@/types/lista-compra';
import type { Produto } from '@/types/produtos';

export function useListaCompraController(empresaId: string) {
  const queryClient = useQueryClient();
  const produtoInputRef = useRef<HTMLInputElement>(null);
  const descricaoLivreInputRef = useRef<HTMLInputElement>(null);

  const [modoAvulso, setModoAvulso] = useState(false);
  const [selectedProduto, setSelectedProduto] = useState<Produto | null>(null);
  const [codigoLivre, setCodigoLivre] = useState('');
  const [marcaLivre, setMarcaLivre] = useState('');
  const [descricaoLivre, setDescricaoLivre] = useState('');
  const [aplicacaoLivre, setAplicacaoLivre] = useState('');
  const [cadastrarProduto, setCadastrarProduto] = useState(false);
  const [quantidade, setQuantidade] = useState('1');
  const [urgente, setUrgente] = useState(false);
  const [observacao, setObservacao] = useState('');
  const [entryError, setEntryError] = useState<string | null>(null);
  const [entryFeedback, setEntryFeedback] = useState<string | null>(null);

  const [statusFilter, setStatusFilter] = useState<StatusListaCompraFilter>('A_COMPRAR');
  const [onlyUrgentes, setOnlyUrgentes] = useState(false);
  const [searchText, setSearchText] = useState('');
  const debouncedSearch = useDebouncedValue(searchText, 250);
  const [page, setPage] = useState(1);

  const [selectedById, setSelectedById] = useState<Record<string, ListaCompraItem>>({});
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    setSelectedById({});
    setPage(1);
    setConfirmCancelId(null);
    setActionError(null);
  }, [empresaId]);

  const resumoQuery = useQuery({
    queryKey: ['lista-compra-resumo', empresaId],
    queryFn: () =>
      apiFetch<ListaCompraResumo>(
        `/api/lista-compra/resumo?empresaId=${encodeURIComponent(empresaId)}`,
      ),
    enabled: Boolean(empresaId),
    staleTime: 15_000,
  });

  const listaQuery = useQuery({
    queryKey: [
      'lista-compra',
      { empresaId, status: statusFilter, urgente: onlyUrgentes, q: debouncedSearch, page },
    ],
    queryFn: async () => {
      const params = new URLSearchParams({
        empresaId,
        page: String(page),
        pageSize: '30',
        status: statusFilter,
      });
      if (onlyUrgentes) params.set('urgente', 'true');
      if (debouncedSearch.trim()) params.set('q', debouncedSearch.trim());
      return apiFetch<ListaCompraListResponse>(`/api/lista-compra?${params.toString()}`);
    },
    enabled: Boolean(empresaId),
    placeholderData: keepPreviousData,
  });

  const createMutation = useMutation({
    mutationFn: async (payload: CreateListaCompraPayload) =>
      apiFetch<{ item: ListaCompraItem }>('/api/lista-compra', {
        method: 'POST',
        body: payload,
      }),
    onSuccess: (data) => {
      setEntryError(null);
      const label = data.item.produto
        ? data.item.produto.descricao
        : data.item.descricaoLivre || data.item.codigoLivre || 'Peça';
      setEntryFeedback(`"${label}" adicionada à lista.`);

      setSelectedProduto(null);
      setCodigoLivre('');
      setMarcaLivre('');
      setDescricaoLivre('');
      setAplicacaoLivre('');
      setCadastrarProduto(false);
      setQuantidade('1');
      setUrgente(false);
      setObservacao('');

      void queryClient.invalidateQueries({ queryKey: ['lista-compra'] });
      void queryClient.invalidateQueries({ queryKey: ['lista-compra-resumo'] });
      if (data.item.produtoId && cadastrarProduto) {
        void queryClient.invalidateQueries({ queryKey: ['produtos'] });
      }

      setTimeout(() => {
        if (modoAvulso) descricaoLivreInputRef.current?.focus();
        else produtoInputRef.current?.focus();
      }, 20);
    },
    onError: (error) => {
      setEntryFeedback(null);
      setEntryError(
        error instanceof ApiError
          ? error.message
          : 'Não foi possível adicionar o item à lista.',
      );
    },
  });

  const cancelItemMutation = useMutation({
    mutationFn: async (itemId: string) =>
      apiFetch<{ item: ListaCompraItem }>(`/api/lista-compra/${itemId}/cancelar`, {
        method: 'PATCH',
        body: { empresaId },
      }),
    onSuccess: (_, itemId) => {
      setActionError(null);
      setConfirmCancelId(null);
      setSelectedById((prev) => {
        if (!prev[itemId]) return prev;
        const next = { ...prev };
        delete next[itemId];
        return next;
      });
      void queryClient.invalidateQueries({ queryKey: ['lista-compra'] });
      void queryClient.invalidateQueries({ queryKey: ['lista-compra-resumo'] });
    },
    onError: (error) => {
      setActionError(
        error instanceof ApiError ? error.message : 'Não foi possível cancelar o item.',
      );
    },
  });

  const handleQuickAdd = (event: FormEvent) => {
    event.preventDefault();
    if (!empresaId) return;

    const qtdNum = Number(quantidade.replace(',', '.'));
    if (!Number.isFinite(qtdNum) || qtdNum <= 0) {
      setEntryError('Informe uma quantidade maior que zero.');
      return;
    }

    if (!modoAvulso) {
      if (!selectedProduto) {
        setEntryError('Selecione uma peça do catálogo ou alterne para lançamento avulso.');
        return;
      }
      setEntryError(null);
      createMutation.mutate({
        empresaId,
        produtoId: selectedProduto.id,
        quantidade: qtdNum,
        urgente,
        observacao: observacao.trim() || null,
      });
      return;
    }

    if (!descricaoLivre.trim() && !codigoLivre.trim()) {
      setEntryError('Informe ao menos a descrição ou o código da peça avulsa.');
      return;
    }

    setEntryError(null);
    createMutation.mutate({
      empresaId,
      codigoLivre: codigoLivre.trim() || null,
      marcaLivre: marcaLivre.trim() || null,
      descricaoLivre: descricaoLivre.trim() || null,
      aplicacaoLivre: aplicacaoLivre.trim() || null,
      quantidade: qtdNum,
      urgente,
      observacao: observacao.trim() || null,
      cadastrarProduto,
    });
  };

  const items = listaQuery.data?.items ?? [];
  const pagination = listaQuery.data?.pagination ?? { page, pageSize: 30, total: 0, totalPages: 1 };
  const selectableItemsOnPage = useMemo(
    () => items.filter((item) => item.status === 'A_COMPRAR'),
    [items],
  );
  const allPageSelected =
    selectableItemsOnPage.length > 0 &&
    selectableItemsOnPage.every((item) => Boolean(selectedById[item.id]));
  const selectedList = useMemo(() => Object.values(selectedById), [selectedById]);

  const toggleSelectItem = (item: ListaCompraItem) => {
    if (item.status !== 'A_COMPRAR') return;
    setSelectedById((prev) => {
      const next = { ...prev };
      if (next[item.id]) delete next[item.id];
      else next[item.id] = item;
      return next;
    });
  };

  const toggleSelectAllPage = () => {
    setSelectedById((prev) => {
      const next = { ...prev };
      if (allPageSelected) {
        for (const item of selectableItemsOnPage) delete next[item.id];
      } else {
        for (const item of selectableItemsOnPage) next[item.id] = item;
      }
      return next;
    });
  };

  const removeFromSelection = (listaItemId: string) => {
    setSelectedById((prev) => {
      const next = { ...prev };
      delete next[listaItemId];
      return next;
    });
  };

  return {
    produtoInputRef,
    descricaoLivreInputRef,
    modoAvulso,
    toggleModoAvulso: () => {
      setModoAvulso((prev) => !prev);
      setEntryError(null);
      setEntryFeedback(null);
    },
    selectedProduto,
    selectProduto: (prod: Produto | null) => {
      setSelectedProduto(prod);
      setEntryError(null);
      setEntryFeedback(null);
    },
    codigoLivre,
    setCodigoLivre,
    marcaLivre,
    setMarcaLivre,
    descricaoLivre,
    setDescricaoLivre,
    aplicacaoLivre,
    setAplicacaoLivre,
    cadastrarProduto,
    setCadastrarProduto,
    quantidade,
    setQuantidade,
    urgente,
    setUrgente,
    observacao,
    setObservacao,
    entryError,
    entryFeedback,
    isCreating: createMutation.isPending,
    handleQuickAdd,
    statusFilter,
    setStatusFilter: (next: StatusListaCompraFilter) => {
      setStatusFilter(next);
      setPage(1);
    },
    onlyUrgentes,
    toggleUrgentes: () => {
      setOnlyUrgentes((prev) => !prev);
      setPage(1);
    },
    searchText,
    setSearchText: (val: string) => {
      setSearchText(val);
      setPage(1);
    },
    page,
    setPage,
    resumo: resumoQuery.data,
    listaQuery,
    items,
    pagination,
    selectableCount: selectableItemsOnPage.length,
    allPageSelected,
    selectedById,
    selectedList,
    selectedCount: selectedList.length,
    toggleSelectItem,
    toggleSelectAllPage,
    clearSelection: () => setSelectedById({}),
    removeFromSelection,
    confirmCancelId,
    setConfirmCancelId,
    isCanceling: cancelItemMutation.isPending,
    confirmCancelItem: (id: string) => cancelItemMutation.mutate(id),
    actionError,
  };
}
