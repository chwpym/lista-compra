import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, Plus, ShoppingCart, Sparkles, UserPlus } from 'lucide-react';
import {
  FornecedorAutocomplete,
  type SelectedFornecedor,
} from '@/components/FornecedorAutocomplete';
import { ModalDialog } from '@/components/ModalDialog';
import { PessoaModal } from '@/components/PessoaModal';
import {
  GerarPedidoExtraItemForm,
  type DraftExtraRow,
} from '@/components/pedidos/GerarPedidoExtraItemForm';
import {
  GerarPedidoItensList,
  type DraftListaRow,
} from '@/components/pedidos/GerarPedidoItensList';
import { ApiError, apiFetch } from '@/lib/api';
import { formatCurrencyBr } from '@/lib/formatters';
import {
  applySuggestedPricesToRows,
  buildCreatePedidoPayload,
  computeTotalEstimado,
} from '@/lib/gerar-pedido-payload';
import type { ListaCompraItem } from '@/types/lista-compra';
import type {
  CreatePedidoPayload,
  PedidoDetalhe,
  SugestaoFornecedorItem,
} from '@/types/pedidos';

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
  const [novoFornecedorOpen, setNovoFornecedorOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setFornecedor(null);
    setObservacao('');
    setRows(
      selectedItems.map((item) => ({
        listaItem: item,
        quantidadePedida: item.quantidade !== null ? String(item.quantidade) : '',
        valorUnitario: '',
      })),
    );
    setExtras([]);
    setShowAddExtra(false);
    setNovoFornecedorOpen(false);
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
      applySuggestedPricesToRows(prev, (r) => r.listaItem.produtoId, sugestoesByProdutoId),
    );
    setExtras((prev) =>
      applySuggestedPricesToRows(prev, (e) => e.produto?.id, sugestoesByProdutoId),
    );
  };

  const totalEstimado = useMemo(() => computeTotalEstimado(rows, extras), [rows, extras]);

  const handleUpdateRow = (
    listaItemId: string,
    patch: Partial<Pick<DraftListaRow, 'quantidadePedida' | 'valorUnitario'>>,
  ) =>
    setRows((prev) =>
      prev.map((r) => (r.listaItem.id === listaItemId ? { ...r, ...patch } : r)),
    );

  const handleRemoveRow = (listaItemId: string) => {
    setRows((prev) => prev.filter((r) => r.listaItem.id !== listaItemId));
    onRemoveListaItem?.(listaItemId);
  };

  const handleUpdateExtra = (
    tempId: string,
    patch: Partial<Pick<DraftExtraRow, 'quantidadePedida' | 'valorUnitario'>>,
  ) =>
    setExtras((prev) => prev.map((x) => (x.tempId === tempId ? { ...x, ...patch } : x)));

  const createMutation = useMutation({
    mutationFn: async (payload: CreatePedidoPayload) =>
      apiFetch<{ pedido: PedidoDetalhe }>('/api/pedidos', { method: 'POST', body: payload }),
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
        error instanceof ApiError ? error.message : 'Não foi possível gerar o pedido de compra.',
      );
    },
  });

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const { payload, error } = buildCreatePedidoPayload({
      empresaId,
      fornecedorId: fornecedor?.id ?? null,
      observacao,
      rows,
      extras,
    });
    if (error || !payload) {
      setFormError(error ?? 'Dados inválidos.');
      return;
    }
    setFormError(null);
    createMutation.mutate(payload);
  };

  return (
    <>
      <ModalDialog
        isOpen={isOpen}
        onClose={onClose}
        title="Gerar Pedido para Fornecedor"
        subtitle={`${rows.length + extras.length} item(ns) no rascunho do pedido`}
        size="xl"
        closeOnBackdrop={false}
        footer={
          <div className="flex w-full flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="text-xs text-slate-600 dark:text-slate-300">
              Total estimado:{' '}
              <strong className="font-mono text-sm text-slate-900 tabular-nums dark:text-slate-100">
                {totalEstimado !== null ? formatCurrencyBr(totalEstimado) : 'Não informado'}
              </strong>
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="inline-flex min-h-10 items-center justify-center rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                Cancelar
              </button>
              <button
                type="submit"
                form="gerar-pedido-form"
                disabled={createMutation.isPending || (rows.length === 0 && extras.length === 0)}
                className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-brand-600 px-5 text-sm font-semibold text-brand-fg shadow-xs transition hover:bg-brand-700 disabled:opacity-50 dark:hover:bg-brand-500"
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
              <div className="mb-1 flex items-center justify-between gap-2">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Fornecedor *
                </label>
                <button
                  type="button"
                  onClick={() => setNovoFornecedorOpen(true)}
                  className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-bold text-brand-700 transition hover:bg-brand-50 dark:text-brand-400 dark:hover:bg-brand-500/15"
                >
                  <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>+ Novo Fornecedor</span>
                </button>
              </div>
              <FornecedorAutocomplete
                value={fornecedor}
                onSelect={setFornecedor}
                placeholder="Selecione o fornecedor para este pedido..."
              />
            </div>

            <div>
              <label
                htmlFor="pedido-observacao"
                className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Observação do Pedido
              </label>
              <input
                id="pedido-observacao"
                type="text"
                value={observacao}
                onChange={(e) => setObservacao(e.target.value)}
                placeholder="Ex.: Entrega urgente amanhã, condição 30/60..."
                className="min-h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xs font-bold uppercase tracking-wide text-slate-600 tabular-nums dark:text-slate-400">
              Itens selecionados ({rows.length + extras.length})
            </h2>

            <div className="flex flex-wrap items-center gap-2">
              {fornecedor && hasAnySugestaoPreco && (
                <button
                  type="button"
                  onClick={applyAllSuggestedPrices}
                  className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-brand-200 bg-brand-50 px-2.5 text-xs font-semibold text-brand-700 transition hover:bg-brand-100 dark:border-brand-500/30 dark:bg-brand-500/15 dark:text-brand-300 dark:hover:bg-brand-500/25"
                >
                  <Sparkles className="h-3.5 w-3.5 text-brand-600 dark:text-brand-400" aria-hidden="true" />
                  <span>Aplicar últimos valores</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setShowAddExtra((prev) => !prev)}
                className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{showAddExtra ? 'Fechar item extra' : 'Adicionar item extra'}</span>
              </button>
            </div>
          </div>

          {showAddExtra && (
            <GerarPedidoExtraItemForm
              onError={setFormError}
              onAddExtra={(newRow) => {
                setFormError(null);
                setExtras((prev) => [...prev, newRow]);
                setShowAddExtra(false);
              }}
            />
          )}

          <GerarPedidoItensList
            rows={rows}
            extras={extras}
            sugestoesByProdutoId={sugestoesByProdutoId}
            onUpdateRow={handleUpdateRow}
            onRemoveRow={handleRemoveRow}
            onUpdateExtra={handleUpdateExtra}
            onRemoveExtra={(tempId) => setExtras((prev) => prev.filter((x) => x.tempId !== tempId))}
          />

          {formError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-800 dark:border-red-900/70 dark:bg-red-950/60 dark:text-red-300"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{formError}</span>
            </div>
          )}
        </form>
      </ModalDialog>

      <PessoaModal
        isOpen={novoFornecedorOpen}
        pessoa={null}
        onClose={() => setNovoFornecedorOpen(false)}
        onSaved={(saved) => {
          if (saved.papel !== 'CLIENTE') {
            setFornecedor({
              id: saved.id,
              razaoSocial: saved.razaoSocial,
              nomeFantasia: saved.nomeFantasia,
              documento: saved.documento,
              tipo: saved.tipo,
            });
          }
        }}
      />
    </>
  );
}
