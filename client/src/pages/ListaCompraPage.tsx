import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  Edit3,
  Flame,
  PackagePlus,
  Plus,
  RotateCcw,
  Search,
  ShoppingCart,
  Trash2,
  X,
} from 'lucide-react';
import { EditarListaItemModal } from '@/components/EditarListaItemModal';
import { GerarPedidoModal } from '@/components/GerarPedidoModal';
import { Pagination } from '@/components/Pagination';
import { ProdutoAutocomplete } from '@/components/ProdutoAutocomplete';
import { useEmpresa } from '@/contexts/EmpresaContext';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { ApiError, apiFetch } from '@/lib/api';
import {
  formatDateTimeBr,
  formatDecimalBr,
  formatRelativeDateBr,
} from '@/lib/formatters';
import type {
  CreateListaCompraPayload,
  ListaCompraItem,
  ListaCompraListResponse,
  ListaCompraResumo,
  StatusListaCompraFilter,
} from '@/types/lista-compra';
import type { Produto } from '@/types/produtos';

const STATUS_TABS: Array<{ key: StatusListaCompraFilter; label: string }> = [
  { key: 'A_COMPRAR', label: 'A Comprar' },
  { key: 'EM_PEDIDO', label: 'Em Pedido' },
  { key: 'CONCLUIDO', label: 'Concluídos' },
  { key: 'CANCELADO', label: 'Cancelados' },
  { key: 'TODOS', label: 'Todos' },
];

export function ListaCompraPage() {
  const { empresaAtiva } = useEmpresa();
  const empresaId = empresaAtiva?.id ?? '';
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const produtoInputRef = useRef<HTMLInputElement>(null);
  const descricaoLivreInputRef = useRef<HTMLInputElement>(null);

  // Quick-entry state
  const [mobileEntryExpanded, setMobileEntryExpanded] = useState(true);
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

  // Filters & pagination
  const [statusFilter, setStatusFilter] = useState<StatusListaCompraFilter>('A_COMPRAR');
  const [onlyUrgentes, setOnlyUrgentes] = useState(false);
  const [searchText, setSearchText] = useState('');
  const debouncedSearch = useDebouncedValue(searchText, 250);
  const [page, setPage] = useState(1);

  // Selection & modals
  const [selectedById, setSelectedById] = useState<Record<string, ListaCompraItem>>({});
  const [editingItem, setEditingItem] = useState<ListaCompraItem | null>(null);
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [gerarPedidoOpen, setGerarPedidoOpen] = useState(false);

  // Reset pagination & selection when switching active company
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
      {
        empresaId,
        status: statusFilter,
        urgente: onlyUrgentes,
        q: debouncedSearch,
        page,
      },
    ],
    queryFn: async () => {
      const params = new URLSearchParams({
        empresaId,
        page: String(page),
        pageSize: '30',
        status: statusFilter,
      });
      if (onlyUrgentes) {
        params.set('urgente', 'true');
      }
      if (debouncedSearch.trim()) {
        params.set('q', debouncedSearch.trim());
      }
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
        if (modoAvulso) {
          descricaoLivreInputRef.current?.focus();
        } else {
          produtoInputRef.current?.focus();
        }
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
        error instanceof ApiError
          ? error.message
          : 'Não foi possível cancelar o item.',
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
  const pagination = listaQuery.data?.pagination ?? {
    page,
    pageSize: 30,
    total: 0,
    totalPages: 1,
  };

  const selectableItemsOnPage = useMemo(
    () => items.filter((item) => item.status === 'A_COMPRAR'),
    [items],
  );

  const allPageSelected =
    selectableItemsOnPage.length > 0 &&
    selectableItemsOnPage.every((item) => Boolean(selectedById[item.id]));

  const selectedList = useMemo(() => Object.values(selectedById), [selectedById]);
  const selectedCount = selectedList.length;

  const toggleSelectItem = (item: ListaCompraItem) => {
    if (item.status !== 'A_COMPRAR') return;
    setSelectedById((prev) => {
      const next = { ...prev };
      if (next[item.id]) {
        delete next[item.id];
      } else {
        next[item.id] = item;
      }
      return next;
    });
  };

  const toggleSelectAllPage = () => {
    setSelectedById((prev) => {
      const next = { ...prev };
      if (allPageSelected) {
        for (const item of selectableItemsOnPage) {
          delete next[item.id];
        }
      } else {
        for (const item of selectableItemsOnPage) {
          next[item.id] = item;
        }
      }
      return next;
    });
  };

  const getTabCount = (key: StatusListaCompraFilter): number | null => {
    const r = resumoQuery.data;
    if (!r) return null;
    switch (key) {
      case 'A_COMPRAR':
        return r.aComprar;
      case 'EM_PEDIDO':
        return r.emPedido;
      case 'CONCLUIDO':
        return r.concluidos;
      case 'CANCELADO':
        return r.cancelados;
      case 'TODOS':
        return r.todos;
    }
  };

  const renderStatusBadge = (item: ListaCompraItem) => {
    switch (item.status) {
      case 'A_COMPRAR':
        return (
          <span className="inline-flex items-center rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-900">
            A Comprar
          </span>
        );
      case 'EM_PEDIDO':
        return (
          <span className="inline-flex items-center rounded-full bg-sky-100 px-2.5 py-0.5 text-[11px] font-bold text-sky-900">
            Em Pedido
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
  };

  const renderItemIdentity = (item: ListaCompraItem) => {
    const prod = item.produto;
    const descricao = prod
      ? prod.descricao
      : item.descricaoLivre || item.codigoLivre || 'Item sem descrição';
    const codigoPrincipal = prod
      ? prod.codigoErp || prod.codigoFabricante
      : item.codigoLivre;
    const marca = prod ? prod.marca : item.marcaLivre;
    const aplicacao = prod ? prod.aplicacao : item.aplicacaoLivre;

    return (
      <div className="space-y-1">
        <div className="flex flex-wrap items-center gap-1.5">
          {item.urgente && (
            <span className="inline-flex items-center gap-1 rounded bg-red-600 px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-white">
              <Flame className="h-3 w-3" aria-hidden="true" />
              URGENTE
            </span>
          )}
          {item.produtoId === null && (
            <span className="inline-flex items-center rounded border border-orange-300 bg-orange-100 px-1.5 py-0.5 text-[10px] font-bold text-orange-900">
              Sem cadastro
            </span>
          )}
          {item.origemPedidoItemId && (
            <span className="inline-flex items-center gap-1 rounded border border-violet-300 bg-violet-100 px-1.5 py-0.5 text-[10px] font-bold text-violet-900">
              <RotateCcw className="h-2.5 w-2.5" aria-hidden="true" />
              Retorno parcial
              {item.origemPedidoItem?.pedido?.numero
                ? ` #${item.origemPedidoItem.pedido.numero}`
                : ''}
            </span>
          )}
          {codigoPrincipal && (
            <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs font-bold text-slate-800">
              {codigoPrincipal}
            </span>
          )}
          {marca && (
            <span className="rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[11px] font-semibold text-slate-700">
              {marca}
            </span>
          )}
          <span className="font-semibold text-slate-900">{descricao}</span>
        </div>

        {(aplicacao || item.observacao) && (
          <p className="text-xs text-slate-500">
            {aplicacao && <span>{aplicacao}</span>}
            {aplicacao && item.observacao && <span> • </span>}
            {item.observacao && (
              <span className="font-medium text-slate-700">Obs.: {item.observacao}</span>
            )}
          </p>
        )}

        {item.status === 'EM_PEDIDO' && item.pedidoItem?.pedido && (
          <div className="pt-0.5">
            <Link
              to={`/pedidos/${item.pedidoItem.pedido.id}`}
              className="inline-flex items-center gap-1.5 rounded-full border border-sky-200 bg-sky-50 px-2.5 py-0.5 text-xs font-semibold text-sky-900 transition hover:border-sky-300 hover:bg-sky-100"
            >
              <ShoppingCart className="h-3 w-3 text-sky-700" aria-hidden="true" />
              <span>
                Pedido #{item.pedidoItem.pedido.numero} •{' '}
                {item.pedidoItem.pedido.fornecedor.nomeFantasia ||
                  item.pedidoItem.pedido.fornecedor.razaoSocial}
              </span>
            </Link>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className={`space-y-4 ${selectedCount > 0 ? 'pb-24' : ''}`}>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            Lista a Comprar (Caderno Digital)
          </h2>
          <p className="text-sm text-slate-500">
            Lance rapidamente faltas do balcão, encomendas de clientes e selecione itens para
            gerar pedidos por fornecedor.
          </p>
        </div>

        <Link
          to="/pedidos"
          className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 text-sm font-semibold text-slate-700 shadow-xs transition hover:bg-slate-50"
        >
          <ShoppingCart className="h-4 w-4 text-amber-600" aria-hidden="true" />
          <span>Ver Pedidos</span>
        </Link>
      </div>

      {/* Card de Lançamento Rápido */}
      <section
        aria-label="Lançamento rápido na lista de compras"
        className="rounded-xl border border-slate-200 bg-white shadow-xs"
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-bold text-slate-900">Lançamento Rápido</h3>
            <button
              type="button"
              onClick={() => {
                setModoAvulso((prev) => !prev);
                setEntryError(null);
                setEntryFeedback(null);
              }}
              aria-pressed={modoAvulso}
              className={`inline-flex min-h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition ${
                modoAvulso
                  ? 'border-orange-300 bg-orange-100 text-orange-900'
                  : 'border-slate-300 bg-slate-50 text-slate-700 hover:bg-slate-100'
              }`}
            >
              <PackagePlus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {modoAvulso
                  ? 'Voltar para busca no catálogo'
                  : 'Lançar item avulso (sem cadastro)'}
              </span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setMobileEntryExpanded((prev) => !prev)}
            aria-expanded={mobileEntryExpanded}
            className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 md:hidden"
          >
            <span>{mobileEntryExpanded ? 'Recolher' : 'Expandir'}</span>
            {mobileEntryExpanded ? (
              <ChevronUp className="h-4 w-4" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>

        <form
          onSubmit={handleQuickAdd}
          className={`${mobileEntryExpanded ? 'block' : 'hidden md:block'} space-y-3 p-4`}
        >
          {!modoAvulso ? (
            <div className="grid gap-2.5 md:grid-cols-12 md:items-end">
              <div className="md:col-span-5">
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Peça do Catálogo *
                </label>
                <ProdutoAutocomplete
                  value={selectedProduto}
                  onSelect={(prod) => {
                    setSelectedProduto(prod);
                    setEntryError(null);
                    setEntryFeedback(null);
                  }}
                  inputRef={produtoInputRef}
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5 md:col-span-3 md:grid-cols-2">
                <div>
                  <label
                    htmlFor="quick-qtd"
                    className="mb-1 block text-xs font-semibold text-slate-700"
                  >
                    Qtd. *
                  </label>
                  <input
                    id="quick-qtd"
                    type="number"
                    step="any"
                    min="0.0001"
                    value={quantidade}
                    onChange={(e) => setQuantidade(e.target.value)}
                    className="min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-900"
                  />
                </div>

                <div className="flex items-end">
                  <label className="inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-2.5 text-xs font-bold text-slate-800 select-none has-[:checked]:border-red-300 has-[:checked]:bg-red-50 has-[:checked]:text-red-800">
                    <input
                      type="checkbox"
                      checked={urgente}
                      onChange={(e) => setUrgente(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 accent-red-600"
                    />
                    <span>Urgente</span>
                  </label>
                </div>
              </div>

              <div className="md:col-span-2">
                <label
                  htmlFor="quick-obs"
                  className="mb-1 block text-xs font-semibold text-slate-700"
                >
                  Observação
                </label>
                <input
                  id="quick-obs"
                  type="text"
                  value={observacao}
                  onChange={(e) => setObservacao(e.target.value)}
                  placeholder="Ex.: Encomenda..."
                  className="min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400"
                />
              </div>

              <div className="md:col-span-2">
                <button
                  type="submit"
                  disabled={createMutation.isPending || !empresaId}
                  className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-lg bg-amber-500 px-3 text-sm font-bold text-slate-950 shadow-xs transition hover:bg-amber-400 disabled:opacity-50"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>{createMutation.isPending ? 'Adicionando...' : 'Adicionar à Lista'}</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                <div className="sm:col-span-2">
                  <label
                    htmlFor="avulso-descricao"
                    className="mb-1 block text-xs font-semibold text-slate-700"
                  >
                    Descrição da Peça *
                  </label>
                  <input
                    ref={descricaoLivreInputRef}
                    id="avulso-descricao"
                    type="text"
                    value={descricaoLivre}
                    onChange={(e) => setDescricaoLivre(e.target.value)}
                    placeholder="Ex.: Kit Embreagem, Sonda Lambda..."
                    className="min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
                  />
                </div>

                <div>
                  <label
                    htmlFor="avulso-codigo"
                    className="mb-1 block text-xs font-semibold text-slate-700"
                  >
                    Código / Referência
                  </label>
                  <input
                    id="avulso-codigo"
                    type="text"
                    value={codigoLivre}
                    onChange={(e) => setCodigoLivre(e.target.value)}
                    placeholder="Ex.: VKBC-20015"
                    className="min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
                  />
                </div>

                <div>
                  <label
                    htmlFor="avulso-marca"
                    className="mb-1 block text-xs font-semibold text-slate-700"
                  >
                    Marca
                  </label>
                  <input
                    id="avulso-marca"
                    type="text"
                    value={marcaLivre}
                    onChange={(e) => setMarcaLivre(e.target.value)}
                    placeholder="Ex.: LUK, BOSCH..."
                    className="min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
                  />
                </div>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-12 lg:items-end">
                <div className="lg:col-span-4">
                  <label
                    htmlFor="avulso-aplicacao"
                    className="mb-1 block text-xs font-semibold text-slate-700"
                  >
                    Aplicação / Veículo
                  </label>
                  <input
                    id="avulso-aplicacao"
                    type="text"
                    value={aplicacaoLivre}
                    onChange={(e) => setAplicacaoLivre(e.target.value)}
                    placeholder="Ex.: Gol G5 1.6 2010"
                    className="min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
                  />
                </div>

                <div className="lg:col-span-2">
                  <label
                    htmlFor="avulso-qtd"
                    className="mb-1 block text-xs font-semibold text-slate-700"
                  >
                    Qtd. *
                  </label>
                  <input
                    id="avulso-qtd"
                    type="number"
                    step="any"
                    min="0.0001"
                    value={quantidade}
                    onChange={(e) => setQuantidade(e.target.value)}
                    className="min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm font-semibold"
                  />
                </div>

                <div className="lg:col-span-2">
                  <label className="inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-2.5 text-xs font-bold text-slate-800 select-none has-[:checked]:border-red-300 has-[:checked]:bg-red-50 has-[:checked]:text-red-800">
                    <input
                      type="checkbox"
                      checked={urgente}
                      onChange={(e) => setUrgente(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 accent-red-600"
                    />
                    <span>Urgente</span>
                  </label>
                </div>

                <div className="lg:col-span-2">
                  <label
                    htmlFor="avulso-obs"
                    className="mb-1 block text-xs font-semibold text-slate-700"
                  >
                    Observação
                  </label>
                  <input
                    id="avulso-obs"
                    type="text"
                    value={observacao}
                    onChange={(e) => setObservacao(e.target.value)}
                    placeholder="Cliente / prazo"
                    className="min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
                  />
                </div>

                <div className="lg:col-span-2">
                  <button
                    type="submit"
                    disabled={createMutation.isPending || !empresaId}
                    className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-lg bg-amber-500 px-3 text-sm font-bold text-slate-950 shadow-xs transition hover:bg-amber-400 disabled:opacity-50"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    <span>{createMutation.isPending ? 'Salvando...' : 'Adicionar à Lista'}</span>
                  </button>
                </div>
              </div>

              <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 select-none">
                <input
                  type="checkbox"
                  checked={cadastrarProduto}
                  onChange={(e) => setCadastrarProduto(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 accent-amber-500"
                />
                <span>
                  Já salvar também no cadastro de produtos (sem código ERP)
                </span>
              </label>
            </div>
          )}

          {entryError && (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700"
            >
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{entryError}</span>
            </div>
          )}

          {entryFeedback && (
            <div
              role="status"
              className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{entryFeedback}</span>
            </div>
          )}
        </form>
      </section>

      {/* Abas de Status + Busca */}
      <section
        aria-label="Filtros da lista de compras"
        className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs"
      >
        <div
          role="tablist"
          aria-label="Filtrar itens por status"
          className="flex flex-nowrap items-center overflow-x-auto border-b border-slate-200 px-2 pt-1"
        >
          {STATUS_TABS.map((tab) => {
            const isSelected = statusFilter === tab.key;
            const count = getTabCount(tab.key);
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
                className={`AppTabs-tab inline-flex shrink-0 items-center gap-2 px-3.5 py-3 text-sm font-semibold whitespace-nowrap transition ${
                  isSelected
                    ? 'text-slate-900'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <span>{tab.label}</span>
                {count !== null && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                      isSelected
                        ? 'bg-amber-100 text-amber-900'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1">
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
              placeholder="Buscar por código, marca, descrição, aplicação ou observação..."
              aria-label="Buscar itens na lista"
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

          <button
            type="button"
            onClick={() => {
              setOnlyUrgentes((prev) => !prev);
              setPage(1);
            }}
            aria-pressed={onlyUrgentes}
            className={`inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-lg border px-3 text-xs font-bold transition ${
              onlyUrgentes
                ? 'border-red-400 bg-red-100 text-red-900 shadow-xs'
                : 'border-red-200 bg-red-50/60 text-red-800 hover:bg-red-100/70'
            }`}
          >
            <Flame className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Somente Urgentes</span>
            {resumoQuery.data && resumoQuery.data.urgentes > 0 && (
              <span className="rounded-full bg-red-600 px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                {resumoQuery.data.urgentes}
              </span>
            )}
          </button>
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

      {listaQuery.isError && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700"
        >
          {listaQuery.error instanceof ApiError
            ? listaQuery.error.message
            : 'Erro ao carregar a lista de compras.'}
        </div>
      )}

      {/* Listagem */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        {listaQuery.isLoading ? (
          <div className="p-8 text-center text-sm text-slate-500">
            Carregando lista a comprar...
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 p-10 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
              <ClipboardList className="h-6 w-6" aria-hidden="true" />
            </div>
            <p className="text-sm font-semibold text-slate-800">
              Nenhum item encontrado nesta visualização
            </p>
            <p className="max-w-md text-xs text-slate-500">
              Use o lançamento rápido acima para adicionar peças faltantes ou altere os
              filtros de status.
            </p>
          </div>
        ) : (
          <>
            {/* Mobile select-all helper when items are selectable */}
            {selectableItemsOnPage.length > 0 && (
              <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-2.5 md:hidden">
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
                  <input
                    type="checkbox"
                    checked={allPageSelected}
                    onChange={toggleSelectAllPage}
                    className="h-4 w-4 rounded border-slate-300 accent-amber-500"
                  />
                  <span>Selecionar todos da página ({selectableItemsOnPage.length})</span>
                </label>
              </div>
            )}

            {/* Desktop table */}
            <div
              tabIndex={0}
              role="region"
              aria-label="Itens da lista de compras"
              className="hidden overflow-x-auto md:block"
            >
              <table className="w-full border-collapse text-left text-sm">
                <thead className="sticky top-0 border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600">
                  <tr>
                    <th className="w-11 px-4 py-3 text-center">
                      {selectableItemsOnPage.length > 0 && (
                        <input
                          type="checkbox"
                          checked={allPageSelected}
                          onChange={toggleSelectAllPage}
                          aria-label="Selecionar todos os itens da página"
                          className="h-4 w-4 rounded border-slate-300 accent-amber-500"
                        />
                      )}
                    </th>
                    <th className="px-4 py-3">Peça / Descrição</th>
                    <th className="px-4 py-3 text-right">Qtd.</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Lançado por</th>
                    <th className="px-4 py-3 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items.map((item) => {
                    const isSelectable = item.status === 'A_COMPRAR';
                    const isChecked = Boolean(selectedById[item.id]);
                    const confirmingCancel = confirmCancelId === item.id;

                    return (
                      <tr
                        key={item.id}
                        className={`transition ${
                          isChecked
                            ? 'bg-amber-50/70'
                            : item.urgente && item.status === 'A_COMPRAR'
                              ? 'bg-red-50/30 hover:bg-red-50/50'
                              : 'hover:bg-slate-50/80'
                        }`}
                      >
                        <td className="px-4 py-3 text-center">
                          {isSelectable && (
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => toggleSelectItem(item)}
                              aria-label={`Selecionar ${item.produto?.descricao ?? item.descricaoLivre ?? 'item'}`}
                              className="h-4 w-4 rounded border-slate-300 accent-amber-500"
                            />
                          )}
                        </td>
                        <td className="px-4 py-3">{renderItemIdentity(item)}</td>
                        <td className="whitespace-nowrap px-4 py-3 text-right font-mono text-sm font-bold text-slate-900">
                          {formatDecimalBr(item.quantidade, 3)}{' '}
                          <span className="text-xs font-normal text-slate-500">
                            {item.produto?.unidade ?? 'UN'}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">
                          {renderStatusBadge(item)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">
                          <p className="text-xs font-semibold text-slate-800">
                            {item.criadoPor.nome}
                          </p>
                          <p
                            className="text-[11px] text-slate-500"
                            title={formatDateTimeBr(item.createdAt)}
                          >
                            {formatRelativeDateBr(item.createdAt)}
                          </p>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right">
                          {item.status === 'A_COMPRAR' ? (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setEditingItem(item)}
                                className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
                              >
                                <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Editar</span>
                              </button>

                              {confirmingCancel ? (
                                <div className="inline-flex items-center gap-1">
                                  <button
                                    type="button"
                                    disabled={cancelItemMutation.isPending}
                                    onClick={() => cancelItemMutation.mutate(item.id)}
                                    className="inline-flex min-h-9 items-center rounded-lg bg-red-600 px-2.5 text-xs font-bold text-white hover:bg-red-700 disabled:opacity-50"
                                  >
                                    Confirmar
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmCancelId(null)}
                                    className="inline-flex min-h-9 items-center rounded-lg border border-slate-200 bg-white px-2 text-xs font-semibold text-slate-600 hover:bg-slate-100"
                                  >
                                    Não
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmCancelId(item.id)}
                                  aria-label="Cancelar item da lista"
                                  title="Cancelar item"
                                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                                >
                                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                </button>
                              )}
                            </div>
                          ) : item.status === 'EM_PEDIDO' && item.pedidoItem?.pedido ? (
                            <Link
                              to={`/pedidos/${item.pedidoItem.pedido.id}`}
                              className="inline-flex min-h-9 items-center rounded-lg border border-sky-200 bg-sky-50 px-2.5 text-xs font-semibold text-sky-900 hover:bg-sky-100"
                            >
                              Abrir Pedido
                            </Link>
                          ) : (
                            <span className="text-xs text-slate-400">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <ul className="divide-y divide-slate-200 md:hidden">
              {items.map((item) => {
                const isSelectable = item.status === 'A_COMPRAR';
                const isChecked = Boolean(selectedById[item.id]);
                const confirmingCancel = confirmCancelId === item.id;

                return (
                  <li
                    key={item.id}
                    className={`space-y-2.5 p-4 ${
                      isChecked
                        ? 'bg-amber-50/70'
                        : item.urgente && item.status === 'A_COMPRAR'
                          ? 'bg-red-50/30'
                          : ''
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2.5">
                        {isSelectable && (
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => toggleSelectItem(item)}
                            aria-label={`Selecionar ${item.produto?.descricao ?? item.descricaoLivre ?? 'item'}`}
                            className="mt-1 h-4 w-4 rounded border-slate-300 accent-amber-500"
                          />
                        )}
                        <div className="min-w-0">{renderItemIdentity(item)}</div>
                      </div>
                      <div className="shrink-0">{renderStatusBadge(item)}</div>
                    </div>

                    <div className="flex items-center justify-between text-xs text-slate-600">
                      <span>
                        Qtd.:{' '}
                        <strong className="font-mono text-sm text-slate-900">
                          {formatDecimalBr(item.quantidade, 3)} {item.produto?.unidade ?? 'UN'}
                        </strong>
                      </span>
                      <span title={formatDateTimeBr(item.createdAt)}>
                        {item.criadoPor.nome} • {formatRelativeDateBr(item.createdAt)}
                      </span>
                    </div>

                    {item.status === 'A_COMPRAR' && (
                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => setEditingItem(item)}
                          className="inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700"
                        >
                          <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Editar</span>
                        </button>

                        {confirmingCancel ? (
                          <>
                            <button
                              type="button"
                              disabled={cancelItemMutation.isPending}
                              onClick={() => cancelItemMutation.mutate(item.id)}
                              className="inline-flex min-h-10 items-center justify-center rounded-lg bg-red-600 px-3 text-xs font-bold text-white"
                            >
                              Confirmar
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmCancelId(null)}
                              className="inline-flex min-h-10 items-center justify-center rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700"
                            >
                              Não
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmCancelId(item.id)}
                            className="inline-flex min-h-10 items-center justify-center gap-1 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-red-700"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Cancelar</span>
                          </button>
                        )}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>

            <Pagination
              pagination={pagination}
              onPageChange={setPage}
              isLoading={listaQuery.isFetching}
            />
          </>
        )}
      </div>

      {/* Barra Flutuante de Seleção Múltipla */}
      {selectedCount > 0 && (
        <div
          role="region"
          aria-label="Ações para itens selecionados"
          className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-slate-900 px-4 py-3 text-white shadow-2xl lg:left-64"
        >
          <div className="mx-auto flex max-w-6xl flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-semibold">
                <span className="mr-1.5 inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-amber-500 px-2 text-xs font-extrabold text-slate-950">
                  {selectedCount}
                </span>
                {selectedCount === 1 ? 'item selecionado' : 'itens selecionados'}
              </p>

              <button
                type="button"
                onClick={() => setSelectedById({})}
                className="text-xs font-semibold text-slate-300 underline hover:text-white"
              >
                Limpar seleção
              </button>
            </div>

            <button
              type="button"
              onClick={() => setGerarPedidoOpen(true)}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-amber-500 px-5 text-sm font-bold text-slate-950 shadow-sm transition hover:bg-amber-400"
            >
              <ShoppingCart className="h-4 w-4" aria-hidden="true" />
              <span>Gerar Pedido para Fornecedor</span>
            </button>
          </div>
        </div>
      )}

      <EditarListaItemModal
        item={editingItem}
        onClose={() => setEditingItem(null)}
      />

      <GerarPedidoModal
        isOpen={gerarPedidoOpen}
        empresaId={empresaId}
        selectedItems={selectedList}
        onClose={() => setGerarPedidoOpen(false)}
        onRemoveListaItem={(listaItemId) => {
          setSelectedById((prev) => {
            const next = { ...prev };
            delete next[listaItemId];
            return next;
          });
        }}
        onSuccess={(pedido) => {
          setSelectedById({});
          setGerarPedidoOpen(false);
          navigate(`/pedidos/${pedido.id}`, { state: { justCreated: true } });
        }}
      />
    </div>
  );
}
