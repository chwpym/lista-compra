import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowLeft,
  Ban,
  Check,
  CheckCircle2,
  Copy,
  FileCode2,
  Flame,
  Plus,
  Printer,
  Trash2,
} from 'lucide-react';
import { CancelarPedidoModal } from '@/components/CancelarPedidoModal';
import { ProdutoAutocomplete } from '@/components/ProdutoAutocomplete';
import { useEmpresa } from '@/contexts/EmpresaContext';
import { ApiError, apiFetch } from '@/lib/api';
import {
  formatCurrencyBr,
  formatDateTimeBr,
  formatDecimalBr,
  formatDocumento,
} from '@/lib/formatters';
import { renderPedidoStatusBadge } from '@/pages/PedidosPage';
import type { PedidoDetalhe, StatusPedidoItem } from '@/types/pedidos';
import type { Produto } from '@/types/produtos';

function renderItemStatusBadge(status: StatusPedidoItem) {
  switch (status) {
    case 'PENDENTE':
      return (
        <span className="inline-flex items-center rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-900">
          Pendente
        </span>
      );
    case 'PARCIAL':
      return (
        <span className="inline-flex items-center rounded-full bg-sky-100 px-2.5 py-0.5 text-[11px] font-bold text-sky-900">
          Parcial
        </span>
      );
    case 'RECEBIDO':
      return (
        <span className="inline-flex items-center rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-900">
          Recebido
        </span>
      );
    case 'DEVOLVIDO_LISTA':
      return (
        <span className="inline-flex items-center rounded-full bg-violet-100 px-2.5 py-0.5 text-[11px] font-bold text-violet-900">
          Devolvido à Lista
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

function buildWhatsappText(pedido: PedidoDetalhe): string {
  const fornecedorNome =
    pedido.fornecedor.nomeFantasia || pedido.fornecedor.razaoSocial;
  const lines: string[] = [
    `*PEDIDO DE COMPRA #${pedido.numero}*`,
    `Empresa: ${pedido.empresa.razaoSocial}`,
    `Fornecedor: ${fornecedorNome}`,
    `Data: ${formatDateTimeBr(pedido.createdAt)}`,
  ];

  if (pedido.observacao) {
    lines.push(`Obs.: ${pedido.observacao}`);
  }

  lines.push('', '*Itens:*');

  pedido.itens.forEach((item, index) => {
    const qtd = formatDecimalBr(item.quantidadePedida, 3);
    const un = item.produto?.unidade ?? 'UN';
    const codForn = item.vinculoFornecedor?.codigoFornecedor
      ? ` [Cód. Forn: ${item.vinculoFornecedor.codigoFornecedor}]`
      : '';
    const vlr =
      item.valorUnitario !== null
        ? ` — ${formatCurrencyBr(item.valorUnitario)}`
        : '';
    lines.push(`${index + 1}. ${qtd} ${un} x ${item.descricaoSnapshot}${codForn}${vlr}`);
  });

  if (pedido.resumo.valorTotalEstimado !== null) {
    lines.push('', `*Total estimado:* ${formatCurrencyBr(pedido.resumo.valorTotalEstimado)}`);
  }

  return lines.join('\n');
}

export function PedidoDetalhePage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const { empresaAtiva } = useEmpresa();
  const empresaId = empresaAtiva?.id ?? '';

  const locationState = (location.state ?? {}) as { justCreated?: boolean };

  const [copied, setCopied] = useState(false);
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [actionFeedback, setActionFeedback] = useState<string | null>(
    locationState.justCreated
      ? 'Pedido gerado com sucesso! Você já pode copiar a lista para WhatsApp ou imprimir.'
      : null,
  );
  const [actionError, setActionError] = useState<string | null>(null);

  // Add item form while ABERTO with zero receipts
  const [showAddItem, setShowAddItem] = useState(false);
  const [addProduto, setAddProduto] = useState<Produto | null>(null);
  const [addDescricao, setAddDescricao] = useState('');
  const [addCodigo, setAddCodigo] = useState('');
  const [addMarca, setAddMarca] = useState('');
  const [addQtd, setAddQtd] = useState('1');
  const [addValor, setAddValor] = useState('');

  const pedidoQuery = useQuery({
    queryKey: ['pedido', id, empresaId],
    queryFn: async () => {
      const qs = empresaId ? `?empresaId=${encodeURIComponent(empresaId)}` : '';
      return apiFetch<{ pedido: PedidoDetalhe }>(`/api/pedidos/${id}${qs}`);
    },
    enabled: Boolean(id),
  });

  const addItemMutation = useMutation({
    mutationFn: async (body: Record<string, unknown>) =>
      apiFetch<{ pedido: PedidoDetalhe }>(`/api/pedidos/${id}/itens`, {
        method: 'POST',
        body,
      }),
    onSuccess: (data) => {
      queryClient.setQueryData(['pedido', id, empresaId], data);
      void queryClient.invalidateQueries({ queryKey: ['pedidos'] });
      setShowAddItem(false);
      setAddProduto(null);
      setAddDescricao('');
      setAddCodigo('');
      setAddMarca('');
      setAddQtd('1');
      setAddValor('');
      setActionError(null);
      setActionFeedback('Item adicionado ao pedido.');
    },
    onError: (error) => {
      setActionError(
        error instanceof ApiError
          ? error.message
          : 'Não foi possível adicionar o item ao pedido.',
      );
    },
  });

  const removeItemMutation = useMutation({
    mutationFn: async (itemId: string) => {
      const qs = empresaId ? `?empresaId=${encodeURIComponent(empresaId)}` : '';
      return apiFetch<{ pedido: PedidoDetalhe }>(
        `/api/pedidos/${id}/itens/${itemId}${qs}`,
        { method: 'DELETE' },
      );
    },
    onSuccess: (data) => {
      queryClient.setQueryData(['pedido', id, empresaId], data);
      void queryClient.invalidateQueries({ queryKey: ['pedidos'] });
      void queryClient.invalidateQueries({ queryKey: ['lista-compra'] });
      void queryClient.invalidateQueries({ queryKey: ['lista-compra-resumo'] });
      setActionError(null);
      setActionFeedback('Item removido do pedido.');
    },
    onError: (error) => {
      setActionError(
        error instanceof ApiError
          ? error.message
          : 'Não foi possível remover o item do pedido.',
      );
    },
  });

  const pedido = pedidoQuery.data?.pedido;

  const handleCopyWhatsapp = async () => {
    if (!pedido) return;
    try {
      await navigator.clipboard.writeText(buildWhatsappText(pedido));
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setActionError('Não foi possível copiar para a área de transferência.');
    }
  };

  const handleAddItemSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!pedido) return;

    const qtdNum = Number(addQtd.replace(',', '.'));
    if (!Number.isFinite(qtdNum) || qtdNum <= 0) {
      setActionError('Informe uma quantidade maior que zero.');
      return;
    }

    if (!addProduto && !addDescricao.trim() && !addCodigo.trim()) {
      setActionError('Selecione uma peça do catálogo ou informe descrição/código.');
      return;
    }

    let valorNum: number | null = null;
    if (addValor.trim()) {
      const parsed = Number(addValor.replace(',', '.'));
      if (!Number.isFinite(parsed) || parsed < 0) {
        setActionError('Valor unitário inválido.');
        return;
      }
      valorNum = parsed;
    }

    setActionError(null);
    addItemMutation.mutate({
      empresaId: pedido.empresaId,
      produtoId: addProduto?.id ?? null,
      descricao: addProduto ? null : addDescricao.trim() || null,
      codigo: addProduto ? null : addCodigo.trim() || null,
      marca: addProduto ? null : addMarca.trim() || null,
      quantidadePedida: qtdNum,
      valorUnitario: valorNum,
    });
  };

  if (pedidoQuery.isLoading) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
        Carregando detalhes do pedido...
      </div>
    );
  }

  if (pedidoQuery.isError || !pedido) {
    return (
      <div className="space-y-4">
        <Link
          to="/pedidos"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Voltar para Pedidos</span>
        </Link>

        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm font-medium text-red-800"
        >
          {pedidoQuery.error instanceof ApiError
            ? pedidoQuery.error.message
            : 'Pedido não encontrado.'}
        </div>
      </div>
    );
  }

  const fornecedorNome =
    pedido.fornecedor.nomeFantasia || pedido.fornecedor.razaoSocial;
  const temItensDaLista = pedido.itens.some((i) => i.listaCompraOrigem.length > 0);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
        <Link
          to="/pedidos"
          className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Voltar para Pedidos</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void handleCopyWhatsapp()}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-800 shadow-xs transition hover:bg-slate-50"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                <span>Lista copiada!</span>
              </>
            ) : (
              <>
                <Copy className="h-4 w-4 text-slate-600" aria-hidden="true" />
                <span>Copiar lista (WhatsApp)</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-800 shadow-xs transition hover:bg-slate-50"
          >
            <Printer className="h-4 w-4 text-slate-600" aria-hidden="true" />
            <span>Imprimir</span>
          </button>

          {pedido.status !== 'CANCELADO' && pedido.status !== 'CONCLUIDO' && (
            <button
              type="button"
              onClick={() => navigate(`/xml?pedidoId=${pedido.id}`)}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 text-xs font-bold text-slate-950 shadow-xs transition hover:bg-amber-400"
            >
              <FileCode2 className="h-4 w-4" aria-hidden="true" />
              <span>Importar XML para Conferência</span>
            </button>
          )}

          {pedido.podeCancelar && (
            <button
              type="button"
              onClick={() => setCancelModalOpen(true)}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 text-xs font-bold text-red-700 transition hover:bg-red-100"
            >
              <Ban className="h-4 w-4" aria-hidden="true" />
              <span>Cancelar Pedido</span>
            </button>
          )}
        </div>
      </div>

      {actionFeedback && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800 print:hidden"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{actionFeedback}</span>
        </div>
      )}

      {actionError && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800 print:hidden"
        >
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{actionError}</span>
        </div>
      )}

      {/* Cabeçalho do Pedido */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-xl font-bold text-slate-900">
                Pedido #{pedido.numero}
              </h2>
              {renderPedidoStatusBadge(pedido.status)}
            </div>
            <p className="text-base font-semibold text-slate-800">{fornecedorNome}</p>
            <p className="text-xs text-slate-500">
              {formatDocumento(pedido.fornecedor.documento, pedido.fornecedor.tipo)}
              {pedido.fornecedor.nomeFantasia
                ? ` • ${pedido.fornecedor.razaoSocial}`
                : ''}
              {pedido.fornecedor.telefone ? ` • ${pedido.fornecedor.telefone}` : ''}
            </p>
            {pedido.observacao && (
              <p className="mt-2 rounded-lg bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700">
                <strong>Observação:</strong> {pedido.observacao}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs sm:min-w-[260px]">
            <div>
              <p className="text-slate-500">Empresa</p>
              <p className="font-semibold text-slate-900">{pedido.empresa.codigoErp}</p>
            </div>
            <div>
              <p className="text-slate-500">Criado por</p>
              <p className="font-semibold text-slate-900">{pedido.criadoPor.nome}</p>
            </div>
            <div>
              <p className="text-slate-500">Emissão</p>
              <p className="font-semibold text-slate-900">
                {formatDateTimeBr(pedido.createdAt)}
              </p>
            </div>
            <div>
              <p className="text-slate-500">Total estimado</p>
              <p className="font-mono font-bold text-slate-900">
                {pedido.resumo.valorTotalEstimado !== null
                  ? formatCurrencyBr(pedido.resumo.valorTotalEstimado)
                  : '—'}
              </p>
            </div>
          </div>
        </div>

        {/* Barra de progresso */}
        <div className="mt-4 border-t border-slate-100 pt-4">
          <div className="mb-1.5 flex items-center justify-between text-xs font-semibold text-slate-600">
            <span>
              Progresso de recebimento ({pedido.resumo.itensRecebidosCompletos} de{' '}
              {pedido.resumo.totalItens} itens concluídos)
            </span>
            <span>
              {formatDecimalBr(pedido.resumo.totalQuantidadeRecebida, 2)} /{' '}
              {formatDecimalBr(pedido.resumo.totalQuantidadePedida, 2)} (
              {pedido.resumo.percentualRecebido}%)
            </span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
            <div
              className={`h-full rounded-full transition-all ${
                pedido.status === 'CANCELADO'
                  ? 'bg-slate-400'
                  : pedido.resumo.percentualRecebido >= 100
                    ? 'bg-emerald-500'
                    : pedido.resumo.percentualRecebido > 0
                      ? 'bg-sky-500'
                      : 'bg-amber-400'
              }`}
              style={{ width: `${pedido.resumo.percentualRecebido}%` }}
            />
          </div>
        </div>
      </section>

      {/* Itens do Pedido */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-3">
          <h3 className="text-sm font-bold text-slate-900">
            Itens do Pedido ({pedido.itens.length})
          </h3>

          {pedido.podeCancelar && (
            <button
              type="button"
              onClick={() => setShowAddItem((prev) => !prev)}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 print:hidden"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{showAddItem ? 'Fechar inclusão' : 'Adicionar item'}</span>
            </button>
          )}
        </div>

        {showAddItem && pedido.podeCancelar && (
          <form
            onSubmit={handleAddItemSubmit}
            className="space-y-3 border-b border-slate-200 bg-amber-50/40 p-4 print:hidden"
          >
            <p className="text-xs font-bold text-slate-800">
              Adicionar item extra neste pedido em aberto
            </p>
            <ProdutoAutocomplete
              value={addProduto}
              onSelect={setAddProduto}
              placeholder="Buscar peça do catálogo (opcional)..."
            />
            {!addProduto && (
              <div className="grid gap-2 sm:grid-cols-3">
                <input
                  type="text"
                  value={addCodigo}
                  onChange={(e) => setAddCodigo(e.target.value)}
                  placeholder="Código / Ref."
                  aria-label="Código da peça"
                  className="min-h-9 rounded-lg border border-slate-300 bg-white px-3 text-xs"
                />
                <input
                  type="text"
                  value={addMarca}
                  onChange={(e) => setAddMarca(e.target.value)}
                  placeholder="Marca"
                  aria-label="Marca da peça"
                  className="min-h-9 rounded-lg border border-slate-300 bg-white px-3 text-xs"
                />
                <input
                  type="text"
                  value={addDescricao}
                  onChange={(e) => setAddDescricao(e.target.value)}
                  placeholder="Descrição *"
                  aria-label="Descrição da peça"
                  className="min-h-9 rounded-lg border border-slate-300 bg-white px-3 text-xs"
                />
              </div>
            )}
            <div className="flex flex-wrap items-end gap-2">
              <div className="w-28">
                <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                  Qtd. pedida
                </label>
                <input
                  type="number"
                  step="any"
                  min="0.0001"
                  value={addQtd}
                  onChange={(e) => setAddQtd(e.target.value)}
                  className="min-h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-semibold"
                />
              </div>
              <div className="w-36">
                <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                  Valor unit. (R$)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={addValor}
                  onChange={(e) => setAddValor(e.target.value)}
                  placeholder="Opcional"
                  className="min-h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs"
                />
              </div>
              <button
                type="submit"
                disabled={addItemMutation.isPending}
                className="inline-flex min-h-9 items-center gap-1 rounded-lg bg-amber-500 px-3.5 text-xs font-bold text-slate-950 hover:bg-amber-400 disabled:opacity-50"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{addItemMutation.isPending ? 'Incluindo...' : 'Incluir'}</span>
              </button>
            </div>
          </form>
        )}

        {/* Desktop table */}
        <div
          tabIndex={0}
          role="region"
          aria-label="Itens do pedido"
          className="hidden overflow-x-auto md:block"
        >
          <table className="w-full border-collapse text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600">
              <tr>
                <th className="px-4 py-3">Produto / Descrição</th>
                <th className="px-4 py-3 text-right">Qtd. Pedida</th>
                <th className="px-4 py-3 text-right">Qtd. Recebida</th>
                <th className="px-4 py-3 text-right">Saldo Faltante</th>
                <th className="px-4 py-3 text-right">Valor Unit.</th>
                <th className="px-4 py-3">Status</th>
                {pedido.podeCancelar && pedido.itens.length > 1 && (
                  <th className="px-4 py-3 text-right print:hidden">Ações</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pedido.itens.map((item) => {
                const isUrgente = item.listaCompraOrigem.some((l) => l.urgente);
                return (
                  <tr key={item.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {isUrgente && (
                          <span className="inline-flex items-center gap-0.5 rounded bg-red-600 px-1.5 py-0.5 text-[10px] font-bold uppercase text-white">
                            <Flame className="h-2.5 w-2.5" aria-hidden="true" />
                            Urgente
                          </span>
                        )}
                        <span className="font-semibold text-slate-900">
                          {item.descricaoSnapshot}
                        </span>
                      </div>
                      {(item.vinculoFornecedor?.codigoFornecedor ||
                        item.listaCompraOrigem.some((l) => l.observacao)) && (
                        <p className="mt-0.5 text-xs text-slate-500">
                          {item.vinculoFornecedor?.codigoFornecedor && (
                            <span>
                              Cód. Fornecedor:{' '}
                              <strong className="font-mono">
                                {item.vinculoFornecedor.codigoFornecedor}
                              </strong>
                            </span>
                          )}
                          {item.vinculoFornecedor?.codigoFornecedor &&
                            item.listaCompraOrigem.some((l) => l.observacao) &&
                            ' • '}
                          {item.listaCompraOrigem
                            .map((l) => l.observacao)
                            .filter(Boolean)
                            .join('; ')}
                        </p>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right font-mono font-semibold text-slate-900">
                      {formatDecimalBr(item.quantidadePedida, 3)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right font-mono text-slate-700">
                      {formatDecimalBr(item.quantidadeRecebida, 3)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right font-mono font-bold text-slate-900">
                      {formatDecimalBr(item.saldoFaltante, 3)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right font-mono text-xs text-slate-700">
                      {formatCurrencyBr(item.valorUnitario)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      {renderItemStatusBadge(item.status)}
                    </td>
                    {pedido.podeCancelar && pedido.itens.length > 1 && (
                      <td className="whitespace-nowrap px-4 py-3 text-right print:hidden">
                        <button
                          type="button"
                          disabled={removeItemMutation.isPending}
                          onClick={() => removeItemMutation.mutate(item.id)}
                          aria-label={`Remover ${item.descricaoSnapshot} do pedido`}
                          title="Remover item (devolve à lista se tiver origem)"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:border-red-200 hover:bg-red-50 hover:text-red-700 disabled:opacity-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Mobile cards */}
        <ul className="divide-y divide-slate-200 md:hidden">
          {pedido.itens.map((item) => (
            <li key={item.id} className="space-y-2 p-4">
              <div className="flex items-start justify-between gap-2">
                <p className="font-semibold text-slate-900">{item.descricaoSnapshot}</p>
                {renderItemStatusBadge(item.status)}
              </div>

              {item.vinculoFornecedor?.codigoFornecedor && (
                <p className="text-xs text-slate-500">
                  Cód. Fornecedor:{' '}
                  <strong className="font-mono">
                    {item.vinculoFornecedor.codigoFornecedor}
                  </strong>
                </p>
              )}

              <div className="grid grid-cols-3 gap-2 rounded-lg bg-slate-50 p-2.5 text-center text-xs">
                <div>
                  <p className="text-slate-500">Pedida</p>
                  <p className="font-mono font-bold text-slate-900">
                    {formatDecimalBr(item.quantidadePedida, 3)}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Recebida</p>
                  <p className="font-mono font-semibold text-slate-700">
                    {formatDecimalBr(item.quantidadeRecebida, 3)}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Saldo</p>
                  <p className="font-mono font-bold text-amber-800">
                    {formatDecimalBr(item.saldoFaltante, 3)}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs text-slate-600">
                <span>
                  Valor unit.:{' '}
                  <strong className="font-mono text-slate-900">
                    {formatCurrencyBr(item.valorUnitario)}
                  </strong>
                </span>
                {pedido.podeCancelar && pedido.itens.length > 1 && (
                  <button
                    type="button"
                    disabled={removeItemMutation.isPending}
                    onClick={() => removeItemMutation.mutate(item.id)}
                    className="inline-flex items-center gap-1 font-semibold text-red-700"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Remover</span>
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* Notas Fiscais XML vinculadas (preparado para Fase 4) */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs print:hidden">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-slate-900">
            Notas Fiscais (XML) Vinculadas
          </h3>
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
            {pedido.xmlImportacoes.length}
          </span>
        </div>

        {pedido.xmlImportacoes.length === 0 ? (
          <p className="mt-2 text-xs text-slate-500">
            Nenhuma NF-e XML importada para este pedido ainda. Quando a mercadoria chegar,
            use <strong>Importar XML para Conferência</strong> (Fase 4).
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-slate-100">
            {pedido.xmlImportacoes.map((xml) => (
              <li
                key={xml.id}
                className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
              >
                <div>
                  <span className="font-bold text-slate-900">
                    NF {xml.numeroNf} / Série {xml.serie}
                  </span>
                  <span className="ml-2 font-mono text-slate-500">{xml.chaveAcesso}</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-mono font-semibold text-slate-900">
                    {formatCurrencyBr(xml.valorTotal)}
                  </span>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 font-semibold text-slate-700">
                    {xml.status}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <CancelarPedidoModal
        isOpen={cancelModalOpen}
        pedido={{
          id: pedido.id,
          numero: pedido.numero,
          empresaId: pedido.empresaId,
          fornecedorNome,
          temItensDaLista,
        }}
        onClose={() => setCancelModalOpen(false)}
        onCanceled={(_, itensDevolvidos) => {
          setActionError(null);
          setActionFeedback(
            itensDevolvidos > 0
              ? `Pedido cancelado e ${itensDevolvidos} item(ns) devolvido(s) para a Lista a Comprar.`
              : 'Pedido cancelado com sucesso.',
          );
        }}
      />
    </div>
  );
}
