import { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle } from 'lucide-react';
import { ModalDialog } from '@/components/ModalDialog';
import { ApiError, apiFetch } from '@/lib/api';
import type { PedidoDetalhe } from '@/types/pedidos';

interface CancelarPedidoModalProps {
  isOpen: boolean;
  pedido: {
    id: string;
    numero: number;
    empresaId: string;
    fornecedorNome: string;
    temItensDaLista: boolean;
  } | null;
  onClose: () => void;
  onCanceled?: (pedido: PedidoDetalhe, itensDevolvidos: number) => void;
}

export function CancelarPedidoModal({
  isOpen,
  pedido,
  onClose,
  onCanceled,
}: CancelarPedidoModalProps) {
  const queryClient = useQueryClient();
  const [devolverItensParaLista, setDevolverItensParaLista] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setDevolverItensParaLista(true);
    setErrorMsg(null);
  }, [isOpen, pedido?.id]);

  const cancelMutation = useMutation({
    mutationFn: async () =>
      apiFetch<{ pedido: PedidoDetalhe; itensDevolvidos: number }>(
        `/api/pedidos/${pedido!.id}/cancelar`,
        {
          method: 'POST',
          body: {
            empresaId: pedido!.empresaId,
            devolverItensParaLista,
          },
        },
      ),
    onSuccess: (data) => {
      void queryClient.invalidateQueries({ queryKey: ['pedidos'] });
      void queryClient.invalidateQueries({ queryKey: ['pedido', pedido!.id] });
      void queryClient.invalidateQueries({ queryKey: ['lista-compra'] });
      void queryClient.invalidateQueries({ queryKey: ['lista-compra-resumo'] });
      onCanceled?.(data.pedido, data.itensDevolvidos);
      onClose();
    },
    onError: (error) => {
      setErrorMsg(
        error instanceof ApiError
          ? error.message
          : 'Não foi possível cancelar o pedido.',
      );
    },
  });

  if (!pedido) return null;

  return (
    <ModalDialog
      isOpen={isOpen}
      onClose={onClose}
      title={`Cancelar Pedido #${pedido.numero}`}
      subtitle={pedido.fornecedorNome}
      size="md"
      footer={
        <>
          <button
            type="button"
            autoFocus
            onClick={onClose}
            disabled={cancelMutation.isPending}
            className="inline-flex min-h-10 items-center justify-center rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            Voltar
          </button>
          <button
            type="button"
            disabled={cancelMutation.isPending}
            onClick={() => cancelMutation.mutate()}
            className="inline-flex min-h-10 items-center justify-center rounded-lg bg-red-600 px-4 text-sm font-semibold text-white transition hover:bg-red-700 disabled:opacity-50"
          >
            {cancelMutation.isPending ? 'Cancelando...' : 'Confirmar Cancelamento'}
          </button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-sm text-amber-900 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-200">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
          <p>
            Esta ação encerrará o <strong className="tabular-nums">Pedido #{pedido.numero}</strong> como cancelado e
            não poderá ser desfeita.
          </p>
        </div>

        {pedido.temItensDaLista && (
          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-sm select-none dark:border-slate-700 dark:bg-slate-800/70">
            <input
              type="checkbox"
              checked={devolverItensParaLista}
              onChange={(e) => setDevolverItensParaLista(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-amber-500"
            />
            <div>
              <p className="font-semibold text-slate-900 dark:text-slate-100">
                Devolver itens vinculados para a Lista a Comprar
              </p>
              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                Os itens voltarão para o status <strong>A Comprar</strong> para serem pedidos
                a outro fornecedor. Se desmarcar, os itens também serão marcados como cancelados.
              </p>
            </div>
          </label>
        )}

        {errorMsg && (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 dark:border-red-900/70 dark:bg-red-950/60 dark:text-red-300"
          >
            {errorMsg}
          </div>
        )}
      </div>
    </ModalDialog>
  );
}
