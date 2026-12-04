import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, Plus, ShoppingCart, Sparkles, Trash2 } from 'lucide-react';
import {
  FornecedorAutocomplete,
  type SelectedFornecedor,
} from '@/components/FornecedorAutocomplete';
import { ModalDialog } from '@/components/ModalDialog';
import { ProdutoAutocomplete } from '@/components/ProdutoAutocomplete';
import { ApiError, apiFetch } from '@/lib/api';
import { formatCurrencyBr, formatDateBr } from '@/lib/formatters';
import type { ListaCompraItem } from '@/types/lista-compra';
import type {
  CreatePedidoPayload,
  PedidoDetalhe,
  SugestaoFornecedorItem,
} from '@/types/pedidos';
import type { Produto } from '@/types/produtos';

interface DraftListaRow {
  listaItem: ListaCompraItem;
  quantidadePedida: string;
  valorUnitario: string;
}

interface DraftExtraRow {
  tempId: string;
  produto: Produto | null;
  descricao: string;
  marca: string;
  codigo: string;
  quantidadePedida: string;
  valorUnitario: string;
}

interface GerarPedidoModalProps {
  isOpen: boolean;
  empresaId: string;
  selectedItems: ListaCompraItem[];
  onClose: () => void;
  onRemoveListaItem?: (listaItemId: string) => void;
  onSuccess: (pedido: PedidoDetalhe) => void;
}

export function GerarPedidoModal({
  isOpen,
  empresaId,
  selectedItems,
  onClose,
  onRemoveListaItem,
  onSuccess,
}: GerarPedidoModalProps) {
  const queryClient = useQueryClient();

  const [fornecedor, setFornecedor] = useState<SelectedFornecedor | null>(null);
  const [observacao, setObservacao] = useState('');
  const [rows, setRows] = useState<DraftListaRow[]>([]);
  const [extras, setExtras] = useState<DraftExtraRow[]>([]);
  const [showAddExtra, setShowAddExtra] = useState(false);

  const [extraProduto, setExtraProduto] = useState<Produto | null>(null);
  const [extraDescricao, setExtraDescricao] = useState('');
  const [extraMarca, setExtraMarca] = useState('');
  const [extraCodigo, setExtraCodigo] = useState('');
  const [extraQtd, setExtraQtd] = useState('1');
  const [extraValor, setExtraValor] = useState('');

  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setFornecedor(null);
    setObservacao('');
    setRows(
      selectedItems.map((item) => ({
        listaItem: item,
        quantidadePedida: String(item.quantidade),
        valorUnitario: '',
      })),
    );
    setExtras([]);
    setShowAddExtra(false);
    setExtraProduto(null);
    setExtraDescricao('');
    setExtraMarca('');
    setExtraCodigo('');
    setExtraQtd('1');
    setExtraValor('');
    setFormError(null);
  }, [isOpen, selectedItems]);

  const produtoIds = useMemo(
    () =>
      Array.from(
        new Set(
          [
            ...rows.map((r) => r.listaItem.produtoId),
            ...extras.map((e) => e.produto?.id ?? null),
          ].filter((id): id is string => Boolean(id)),
        ),
      ),
    [rows, extras],
  );

  const sugestoesQuery = useQuery({
    queryKey: ['sugestoes-fornecedor', fornecedor?.id, produtoIds],
    queryFn: async () => {
      const params = new URLSearchParams({
        fornecedorId: fornecedor!.id,
        produtoIds: produtoIds.join(','),
      });
      return apiFetch<{ items: SugestaoFornecedorItem[] }>(
        `/api/pedidos/sugestoes-fornecedor?${params.toString()}`,
      );
    },
    enabled: isOpen && Boolean(fornecedor?.id) && produtoIds.length > 0,
    staleTime: 30_000,
  });

  const sugestoesByProdutoId = useMemo(() => {
    const map = new Map<string, SugestaoFornecedorItem>();
    for (const item of sugestoesQuery.data?.items ?? []) {
      map.set(item.produtoId, item);
    }
    return map;
  }, [sugestoesQuery.data]);

  const hasAnySugestaoPreco = useMemo(
    () =>
      rows.some((row) => {
        const pid = row.listaItem.produtoId;
        if (!pid) return false;
        const sug = sugestoesByProdutoId.get(pid);
        return sug?.ultimoValorCompra !== null && sug?.ultimoValorCompra !== undefined;
      }),
    [rows, sugestoesByProdutoId],
  );

  const applyAllSuggestedPrices = () => {
    setRows((prev) =>
      prev.map((row) => {
        const pid = row.listaItem.produtoId;
        const sug = pid ? sugestoesByProdutoId.get(pid) : undefined;
        if (sug?.ultimoValorCompra !== null && sug?.ultimoValorCompra !== undefined) {
          return { ...row, valorUnitario: String(sug.ultimoValorCompra) };
        }
        return row;
      }),
    );
    setExtras((prev) =>
      prev.map((extra) => {
        const pid = extra.produto?.id;
        const sug = pid ? sugestoesByProdutoId.get(pid) : undefined;
        if (sug?.ultimoValorCompra !== null && sug?.ultimoValorCompra !== undefined) {
          return { ...extra, valorUnitario: String(sug.ultimoValorCompra) };
        }
        return extra;
      }),
    );
  };

  const handleAddExtraRow = () => {
    const qtd = Number(extraQtd.replace(',', '.'));
    if (!Number.isFinite(qtd) || qtd <= 0) {
      setFormError('Informe uma quantidade válida para o item extra.');
      return;
    }

    if (!extraProduto && !extraDescricao.trim() && !extraCodigo.trim()) {
      setFormError('Selecione um produto ou informe descrição/código do item extra.');
      return;
    }

    let valorNum: number | null = null;
    if (extraValor.trim()) {
      const parsed = Number(extraValor.replace(',', '.'));
      if (!Number.isFinite(parsed) || parsed < 0) {
        setFormError('Valor unitário do item extra é inválido.');
        return;
      }
      valorNum = parsed;
    }

    setFormError(null);
    setExtras((prev) => [
      ...prev,
      {
        tempId: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        produto: extraProduto,
        descricao: extraDescricao.trim(),
        marca: extraMarca.trim(),
        codigo: extraCodigo.trim(),
        quantidadePedida: String(qtd),
        valorUnitario: valorNum !== null ? String(valorNum) : '',
      },
    ]);

    setExtraProduto(null);
    setExtraDescricao('');
    setExtraMarca('');
    setExtraCodigo('');
    setExtraQtd('1');
    setExtraValor('');
    setShowAddExtra(false);
  };

  const totalEstimado = useMemo(() => {
    let sum = 0;
    let hasValue = false;

    for (const row of rows) {
      const q = Number(row.quantidadePedida.replace(',', '.'));
      const v = Number(row.valorUnitario.replace(',', '.'));
      if (row.valorUnitario.trim() && Number.isFinite(q) && Number.isFinite(v)) {
        hasValue = true;
        sum += q * v;
      }
    }

    for (const extra of extras) {
      const q = Number(extra.quantidadePedida.replace(',', '.'));
      const v = Number(extra.valorUnitario.replace(',', '.'));
      if (extra.valorUnitario.trim() && Number.isFinite(q) && Number.isFinite(v)) {
        hasValue = true;
        sum += q * v;
      }
    }

    return hasValue ? sum : null;
  }, [rows, extras]);

  const createMutation = useMutation({
    mutationFn: async (payload: CreatePedidoPayload) =>
      apiFetch<{ pedido: PedidoDetalhe }>('/api/pedidos', {
        method: 'POST',
        body: payload,
      }),
    onSuccess: (data) => {
      void queryClient.invalidateQueries({ queryKey: ['lista-compra'] });
      void queryClient.invalidateQueries({ queryKey: ['lista-compra-resumo'] });
      void queryClient.invalidateQueries({ queryKey: ['pedidos'] });
      onSuccess(data.pedido);
    },
    onError: (error) => {
      if (error instanceof ApiError && error.status === 409) {
        void queryClient.invalidateQueries({ queryKey: ['lista-compra'] });
        void queryClient.invalidateQueries({ queryKey: ['lista-compra-resumo'] });
      }
      setFormError(
        error instanceof ApiError
          ? error.message
          : 'Não foi possível gerar o pedido de compra.',
      );
    },
  });

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();

    if (!fornecedor) {
      setFormError('Selecione um fornecedor para emitir o pedido.');
      return;
    }

    if (rows.length === 0 && extras.length === 0) {
      setFormError('O pedido precisa conter ao menos 1 item.');
      return;
    }

    const itensLista: NonNullable<CreatePedidoPayload['itensLista']> = [];
    for (const row of rows) {
      const qtd = Number(row.quantidadePedida.replace(',', '.'));
      if (!Number.isFinite(qtd) || qtd <= 0) {
        setFormError('Todas as quantidades devem ser maiores que zero.');
        return;
      }
      let valor: number | null = null;
      if (row.valorUnitario.trim()) {
        const parsed = Number(row.valorUnitario.replace(',', '.'));
        if (!Number.isFinite(parsed) || parsed < 0) {
          setFormError('Há um valor unitário inválido na lista de itens.');
          return;
        }
        valor = parsed;
      }
      itensLista.push({
        listaItemId: row.listaItem.id,
        quantidadePedida: qtd,
        valorUnitario: valor,
      });
    }

    const itensExtras: NonNullable<CreatePedidoPayload['itensExtras']> = [];
    for (const extra of extras) {
      const qtd = Number(extra.quantidadePedida.replace(',', '.'));
      if (!Number.isFinite(qtd) || qtd <= 0) {
        setFormError('Todas as quantidades dos itens extras devem ser maiores que zero.');
        return;
      }
      let valor: number | null = null;
      if (extra.valorUnitario.trim()) {
        const parsed = Number(extra.valorUnitario.replace(',', '.'));
        if (!Number.isFinite(parsed) || parsed < 0) {
          setFormError('Há um valor unitário inválido nos itens extras.');
          return;
        }
        valor = parsed;
      }
      itensExtras.push({
        produtoId: extra.produto?.id ?? null,
        descricao: extra.produto ? null : extra.descricao || null,
        marca: extra.produto ? null : extra.marca || null,
        codigo: extra.produto ? null : extra.codigo || null,
        quantidadePedida: qtd,
        valorUnitario: valor,
      });
    }

    setFormError(null);
    createMutation.mutate({
      empresaId,
      fornecedorId: fornecedor.id,
      observacao: observacao.trim() || null,
      itensLista,
      itensExtras,
    });
  };

  return (
    <ModalDialog
      isOpen={isOpen}
      onClose={onClose}
      title="Gerar Pedido para Fornecedor"
      subtitle={`${rows.length + extras.length} item(ns) no rascunho do pedido`}
      size="xl"
      closeOnBackdrop={false}
      footer={
        <div className="flex w-full flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-xs text-slate-600">
            Total estimado:{' '}
            <strong className="font-mono text-sm text-slate-900">
              {totalEstimado !== null ? formatCurrencyBr(totalEstimado) : 'Não informado'}
            </strong>
          </div>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex min-h-10 items-center justify-center rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              form="gerar-pedido-form"
              disabled={createMutation.isPending || (rows.length === 0 && extras.length === 0)}
              className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-amber-500 px-5 text-sm font-bold text-slate-950 shadow-xs transition hover:bg-amber-400 disabled:opacity-50"
            >
              <ShoppingCart className="h-4 w-4" aria-hidden="true" />
              <span>{createMutation.isPending ? 'Gerando Pedido...' : 'Confirmar Pedido'}</span>
            </button>
          </div>
        </div>
      }
    >
      <form id="gerar-pedido-form" onSubmit={handleSubmit} className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Fornecedor *
            </label>
            <FornecedorAutocomplete
              value={fornecedor}
              onSelect={setFornecedor}
              placeholder="Selecione o fornecedor para este pedido..."
            />
          </div>

          <div>
            <label
              htmlFor="pedido-observacao"
              className="mb-1 block text-xs font-semibold text-slate-700"
            >
              Observação do Pedido
            </label>
            <input
              id="pedido-observacao"
              type="text"
              value={observacao}
              onChange={(e) => setObservacao(e.target.value)}
              placeholder="Ex.: Entrega urgente amanhã, condição 30/60..."
              className="min-h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xs font-bold uppercase tracking-wide text-slate-600">
            Itens selecionados ({rows.length + extras.length})
          </h2>

          <div className="flex flex-wrap items-center gap-2">
            {fornecedor && hasAnySugestaoPreco && (
              <button
                type="button"
                onClick={applyAllSuggestedPrices}
                className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-2.5 text-xs font-semibold text-amber-900 transition hover:bg-amber-100"
              >
                <Sparkles className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
                <span>Aplicar últimos valores</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowAddExtra((prev) => !prev)}
              className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{showAddExtra ? 'Fechar item extra' : 'Adicionar item extra'}</span>
            </button>
          </div>
        </div>

        {showAddExtra && (
          <div className="space-y-3 rounded-xl border border-dashed border-amber-300 bg-amber-50/40 p-3.5">
            <p className="text-xs font-semibold text-slate-800">
              Incluir item direto neste pedido (sem passar pela lista)
            </p>

            <div>
              <ProdutoAutocomplete
                value={extraProduto}
                onSelect={(prod) => {
                  setExtraProduto(prod);
                }}
                placeholder="Buscar peça no catálogo (opcional)..."
              />
            </div>

            {!extraProduto && (
              <div className="grid gap-2 sm:grid-cols-3">
                <input
                  type="text"
                  value={extraCodigo}
                  onChange={(e) => setExtraCodigo(e.target.value)}
                  placeholder="Código / Ref."
                  aria-label="Código do item extra"
                  className="min-h-9 rounded-lg border border-slate-300 bg-white px-3 text-xs"
                />
                <input
                  type="text"
                  value={extraMarca}
                  onChange={(e) => setExtraMarca(e.target.value)}
                  placeholder="Marca"
                  aria-label="Marca do item extra"
                  className="min-h-9 rounded-lg border border-slate-300 bg-white px-3 text-xs"
                />
                <input
                  type="text"
                  value={extraDescricao}
                  onChange={(e) => setExtraDescricao(e.target.value)}
                  placeholder="Descrição da peça *"
                  aria-label="Descrição do item extra"
                  className="min-h-9 rounded-lg border border-slate-300 bg-white px-3 text-xs"
                />
              </div>
            )}

            <div className="flex flex-wrap items-end gap-2">
              <div className="w-28">
                <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                  Quantidade
                </label>
                <input
                  type="number"
                  step="any"
                  min="0.0001"
                  value={extraQtd}
                  onChange={(e) => setExtraQtd(e.target.value)}
                  className="min-h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-semibold"
                />
              </div>
              <div className="w-36">
                <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                  Valor unit. (opcional)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={extraValor}
                  onChange={(e) => setExtraValor(e.target.value)}
                  placeholder="0,00"
                  className="min-h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs"
                />
              </div>
              <button
                type="button"
                onClick={handleAddExtraRow}
                className="inline-flex min-h-9 items-center gap-1 rounded-lg bg-slate-900 px-3 text-xs font-semibold text-white transition hover:bg-slate-800"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Incluir no pedido</span>
              </button>
            </div>
          </div>
        )}

        <div className="space-y-2">
          {rows.map((row) => {
            const { listaItem } = row;
            const prod = listaItem.produto;
            const title = prod
              ? prod.descricao
              : listaItem.descricaoLivre || listaItem.codigoLivre || 'Item avulso';
            const codigo = prod
              ? prod.codigoErp || prod.codigoFabricante
              : listaItem.codigoLivre;
            const marca = prod ? prod.marca : listaItem.marcaLivre;
            const sugestao = prod ? sugestoesByProdutoId.get(prod.id) : undefined;

            return (
              <div
                key={listaItem.id}
                className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {listaItem.urgente && (
                      <span className="rounded bg-red-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-red-800">
                        Urgente
                      </span>
                    )}
                    {listaItem.produtoId === null && (
                      <span className="rounded bg-orange-100 px-1.5 py-0.5 text-[10px] font-semibold text-orange-800">
                        Sem cadastro
                      </span>
                    )}
                    {codigo && (
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-slate-800">
                        {codigo}
                      </span>
                    )}
                    {marca && (
                      <span className="rounded border border-slate-200 px-1.5 py-0.5 text-[11px] font-semibold text-slate-700">
                        {marca}
                      </span>
                    )}
                    <span className="text-sm font-semibold text-slate-900">{title}</span>
                  </div>

                  {listaItem.observacao && (
                    <p className="text-xs text-slate-500">Obs.: {listaItem.observacao}</p>
                  )}

                  {sugestao && (
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-amber-800">
                      <span className="rounded bg-amber-50 px-2 py-0.5 font-medium ring-1 ring-amber-200">
                        Cód. forn.: <strong className="font-mono">{sugestao.codigoFornecedor}</strong>
                        {sugestao.ultimoValorCompra !== null && (
                          <> • Últ. valor: <strong>{formatCurrencyBr(sugestao.ultimoValorCompra)}</strong></>
                        )}
                        {sugestao.dataUltimaCompra && (
                          <> ({formatDateBr(sugestao.dataUltimaCompra)})</>
                        )}
                      </span>
                      {sugestao.ultimoValorCompra !== null && (
                        <button
                          type="button"
                          onClick={() =>
                            setRows((prev) =>
                              prev.map((r) =>
                                r.listaItem.id === listaItem.id
                                  ? { ...r, valorUnitario: String(sugestao.ultimoValorCompra) }
                                  : r,
                              ),
                            )
                          }
                          className="font-bold text-amber-700 underline hover:text-amber-900"
                        >
                          Usar valor
                        </button>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-end gap-2">
                  <div className="w-24">
                    <label
                      htmlFor={`qtd-${listaItem.id}`}
                      className="mb-1 block text-[11px] font-semibold text-slate-600"
                    >
                      Qtd. pedir
                    </label>
                    <input
                      id={`qtd-${listaItem.id}`}
                      type="number"
                      step="any"
                      min="0.0001"
                      value={row.quantidadePedida}
                      onChange={(e) =>
                        setRows((prev) =>
                          prev.map((r) =>
                            r.listaItem.id === listaItem.id
                              ? { ...r, quantidadePedida: e.target.value }
                              : r,
                          ),
                        )
                      }
                      className="min-h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-sm font-semibold text-slate-900"
                    />
                  </div>

                  <div className="w-32">
                    <label
                      htmlFor={`val-${listaItem.id}`}
                      className="mb-1 block text-[11px] font-semibold text-slate-600"
                    >
                      Vlr. unit. (R$)
                    </label>
                    <input
                      id={`val-${listaItem.id}`}
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="Opcional"
                      value={row.valorUnitario}
                      onChange={(e) =>
                        setRows((prev) =>
                          prev.map((r) =>
                            r.listaItem.id === listaItem.id
                              ? { ...r, valorUnitario: e.target.value }
                              : r,
                          ),
                        )
                      }
                      className="min-h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-sm text-slate-900"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setRows((prev) =>
                        prev.filter((r) => r.listaItem.id !== listaItem.id),
                      );
                      onRemoveListaItem?.(listaItem.id);
                    }}
                    aria-label={`Remover ${title} do pedido`}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-400 transition hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })}

          {extras.map((extra) => {
            const title = extra.produto
              ? extra.produto.descricao
              : extra.descricao || extra.codigo || 'Item extra';
            return (
              <div
                key={extra.tempId}
                className="flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50/40 p-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded bg-amber-200/80 px-1.5 py-0.5 text-[10px] font-bold uppercase text-amber-900">
                      Item Extra
                    </span>
                    <span className="text-sm font-semibold text-slate-900">{title}</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-end gap-2">
                  <div className="w-24">
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                      Qtd. pedir
                    </label>
                    <input
                      type="number"
                      step="any"
                      min="0.0001"
                      value={extra.quantidadePedida}
                      onChange={(e) =>
                        setExtras((prev) =>
                          prev.map((x) =>
                            x.tempId === extra.tempId
                              ? { ...x, quantidadePedida: e.target.value }
                              : x,
                          ),
                        )
                      }
                      className="min-h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-sm font-semibold"
                    />
                  </div>
                  <div className="w-32">
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                      Vlr. unit. (R$)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={extra.valorUnitario}
                      onChange={(e) =>
                        setExtras((prev) =>
                          prev.map((x) =>
                            x.tempId === extra.tempId
                              ? { ...x, valorUnitario: e.target.value }
                              : x,
                          ),
                        )
                      }
                      className="min-h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-sm"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setExtras((prev) => prev.filter((x) => x.tempId !== extra.tempId))
                    }
                    aria-label="Remover item extra"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-400 transition hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {formError && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-800"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{formError}</span>
          </div>
        )}
      </form>
    </ModalDialog>
  );
}
