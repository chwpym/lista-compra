import { useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, ArrowLeft, CheckCircle2 } from 'lucide-react';
import { CancelarPedidoModal } from '@/components/CancelarPedidoModal';
import { PedidoDetalheHeader } from '@/components/pedidos/PedidoDetalheHeader';
import { PedidoItensSection } from '@/components/pedidos/PedidoItensSection';
import { PedidoXmlSection } from '@/components/pedidos/PedidoXmlSection';
import { useEmpresa } from '@/contexts/EmpresaContext';
import { ApiError, apiFetch } from '@/lib/api';
import { buildPedidoWhatsappText } from '@/lib/pedido-whatsapp';
import type { PedidoDetalhe } from '@/types/pedidos';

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
  const [showAddItem, setShowAddItem] = useState(false);
  const [actionFeedback, setActionFeedback] = useState<string | null>(
    locationState.justCreated
      ? 'Pedido gerado com sucesso! Você já pode copiar a lista para WhatsApp ou imprimir.'
      : null,
  );
  const [actionError, setActionError] = useState<string | null>(null);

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
      await navigator.clipboard.writeText(buildPedidoWhatsappText(pedido));
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setActionError('Não foi possível copiar para a área de transferência.');
    }
  };

  if (pedidoQuery.isLoading) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
        Carregando detalhes do pedido...
      </div>
    );
  }

  if (pedidoQuery.isError || !pedido) {
    return (
      <div className="space-y-4">
        <Link
          to="/pedidos"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Voltar para Pedidos</span>
        </Link>

        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm font-medium text-red-800 dark:border-red-900/70 dark:bg-red-950/60 dark:text-red-300"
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
      <PedidoDetalheHeader
        pedido={pedido}
        fornecedorNome={fornecedorNome}
        copied={copied}
        onCopyWhatsapp={() => void handleCopyWhatsapp()}
        onPrint={() => window.print()}
        onNavigateXml={() => navigate(`/xml?pedidoId=${pedido.id}`)}
        onOpenCancel={() => setCancelModalOpen(true)}
      />

      {actionFeedback && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800 dark:border-emerald-800/70 dark:bg-emerald-950/50 dark:text-emerald-300 print:hidden"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{actionFeedback}</span>
        </div>
      )}

      {actionError && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800 dark:border-red-900/70 dark:bg-red-950/60 dark:text-red-300 print:hidden"
        >
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{actionError}</span>
        </div>
      )}

      <PedidoItensSection
        pedido={pedido}
        showAddItem={showAddItem}
        onToggleAddItem={() => setShowAddItem((prev) => !prev)}
        isAddingItem={addItemMutation.isPending}
        isRemovingItem={removeItemMutation.isPending}
        onAddItemError={setActionError}
        onSubmitAddItem={(payload) => {
          setActionError(null);
          addItemMutation.mutate({ empresaId: pedido.empresaId, ...payload });
        }}
        onRemoveItem={(itemId) => removeItemMutation.mutate(itemId)}
      />

      <PedidoXmlSection xmlImportacoes={pedido.xmlImportacoes} />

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
