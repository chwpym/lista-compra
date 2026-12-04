import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError, apiFetch } from '@/lib/api';
import type {
  ConfirmarXmlPayload,
  ConfirmarXmlResponse,
  XmlDetalhe,
} from '@/types/xml';

export interface PatchXmlItemInput {
  itemId: string;
  produtoId: string | null;
  pedidoItemId?: string | null;
  fatorConversao?: number;
}

interface UseXmlConferenciaOptions {
  xmlId: string | undefined;
  empresaId: string;
  onItemLinked: (itemId: string) => void;
  onActionError: (message: string | null) => void;
  onConfirmSuccess: (resumo: ConfirmarXmlResponse) => void;
  onConfirmError: (message: string | null) => void;
}

export function useXmlConferencia({
  xmlId,
  empresaId,
  onItemLinked,
  onActionError,
  onConfirmSuccess,
  onConfirmError,
}: UseXmlConferenciaOptions) {
  const queryClient = useQueryClient();

  const xmlQuery = useQuery({
    queryKey: ['xml-detalhe', xmlId, empresaId],
    queryFn: async () => {
      const qs = empresaId ? `?empresaId=${encodeURIComponent(empresaId)}` : '';
      return apiFetch<{ xml: XmlDetalhe }>(`/api/xml/${xmlId}${qs}`);
    },
    enabled: Boolean(xmlId),
  });

  const patchPedidoMutation = useMutation({
    mutationFn: (pedidoId: string | null) =>
      apiFetch<{ xml: XmlDetalhe }>(`/api/xml/${xmlId}/pedido`, {
        method: 'PATCH',
        body: { empresaId: empresaId || undefined, pedidoId },
      }),
    onSuccess: (data) => {
      queryClient.setQueryData(['xml-detalhe', xmlId, empresaId], data);
      void queryClient.invalidateQueries({ queryKey: ['xml'] });
      onActionError(null);
    },
    onError: (error) => {
      onActionError(
        error instanceof ApiError ? error.message : 'Erro ao vincular pedido.',
      );
    },
  });

  const patchItemMutation = useMutation({
    mutationFn: (input: PatchXmlItemInput) =>
      apiFetch<{ xml: XmlDetalhe }>(`/api/xml/${xmlId}/itens/${input.itemId}`, {
        method: 'PATCH',
        body: {
          empresaId: empresaId || undefined,
          produtoId: input.produtoId,
          pedidoItemId: input.pedidoItemId,
          fatorConversao: input.fatorConversao,
        },
      }),
    onSuccess: (data, variables) => {
      queryClient.setQueryData(['xml-detalhe', xmlId, empresaId], data);
      void queryClient.invalidateQueries({ queryKey: ['xml'] });
      if (variables.produtoId) onItemLinked(variables.itemId);
      onActionError(null);
    },
    onError: (error) => {
      onActionError(
        error instanceof ApiError ? error.message : 'Erro ao salvar vínculo do item.',
      );
    },
  });

  const confirmarMutation = useMutation({
    mutationFn: (payload: ConfirmarXmlPayload) =>
      apiFetch<ConfirmarXmlResponse>(`/api/xml/${xmlId}/confirmar`, {
        method: 'POST',
        body: payload,
      }),
    onSuccess: (res) => {
      onConfirmError(null);
      onConfirmSuccess(res);
      void queryClient.invalidateQueries({ queryKey: ['xml'] });
      void queryClient.invalidateQueries({ queryKey: ['xml-detalhe', xmlId] });
      void queryClient.invalidateQueries({ queryKey: ['pedidos'] });
      void queryClient.invalidateQueries({ queryKey: ['pedido'] });
      void queryClient.invalidateQueries({ queryKey: ['lista-compra'] });
      void queryClient.invalidateQueries({ queryKey: ['lista-compra-resumo'] });
      void queryClient.invalidateQueries({ queryKey: ['produtos'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
    onError: (error) => {
      onConfirmError(
        error instanceof ApiError
          ? error.message
          : 'Não foi possível confirmar a conferência.',
      );
    },
  });

  return {
    xmlQuery,
    patchPedidoMutation,
    patchItemMutation,
    confirmarMutation,
  };
}
