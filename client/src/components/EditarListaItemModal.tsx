import { useEffect, useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ModalDialog } from '@/components/ModalDialog';
import { ApiError, apiFetch } from '@/lib/api';
import type { ListaCompraItem, UpdateListaCompraPayload } from '@/types/lista-compra';

interface EditarListaItemModalProps {
  item: ListaCompraItem | null;
  onClose: () => void;
}

export function EditarListaItemModal({ item, onClose }: EditarListaItemModalProps) {
  const queryClient = useQueryClient();
  const isOpen = item !== null;

  const [quantidade, setQuantidade] = useState('1');
  const [urgente, setUrgente] = useState(false);
  const [observacao, setObservacao] = useState('');
  const [codigoLivre, setCodigoLivre] = useState('');
  const [marcaLivre, setMarcaLivre] = useState('');
  const [descricaoLivre, setDescricaoLivre] = useState('');
  const [aplicacaoLivre, setAplicacaoLivre] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!item) return;
    setQuantidade(item.quantidade !== null ? String(item.quantidade) : '');
    setUrgente(item.urgente);
    setObservacao(item.observacao ?? '');
    setCodigoLivre(item.codigoLivre ?? '');
    setMarcaLivre(item.marcaLivre ?? '');
    setDescricaoLivre(item.descricaoLivre ?? '');
    setAplicacaoLivre(item.aplicacaoLivre ?? '');
    setFormError(null);
  }, [item]);

  const updateMutation = useMutation({
    mutationFn: async (payload: UpdateListaCompraPayload) =>
      apiFetch<{ item: ListaCompraItem }>(`/api/lista-compra/${item!.id}`, {
        method: 'PUT',
        body: payload,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['lista-compra'] });
      void queryClient.invalidateQueries({ queryKey: ['lista-compra-resumo'] });
      onClose();
    },
    onError: (error) => {
      setFormError(
        error instanceof ApiError
          ? error.message
          : 'Não foi possível salvar as alterações do item.',
      );
    },
  });

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!item) return;

    let qtdNum: number | null = null;
    if (quantidade.trim().length > 0) {
      const parsed = Number(quantidade.replace(',', '.'));
      if (!Number.isFinite(parsed) || parsed <= 0) {
        setFormError('Informe uma quantidade maior que zero ou deixe em branco (A definir).');
        return;
      }
      qtdNum = parsed;
    }

    if (item.produtoId === null && !descricaoLivre.trim() && !codigoLivre.trim()) {
      setFormError('Informe ao menos a descrição ou o código da peça avulsa.');
      return;
    }

    setFormError(null);
    updateMutation.mutate({
      empresaId: item.empresaId,
      quantidade: qtdNum,
      urgente,
      observacao: observacao.trim() || null,
      ...(item.produtoId === null
        ? {
            codigoLivre: codigoLivre.trim() || null,
            marcaLivre: marcaLivre.trim() || null,
            descricaoLivre: descricaoLivre.trim() || null,
            aplicacaoLivre: aplicacaoLivre.trim() || null,
          }
        : {}),
    });
  };

  const title = item?.produto
    ? item.produto.descricao
    : item?.descricaoLivre || item?.codigoLivre || 'Editar item da lista';

  return (
    <ModalDialog
      isOpen={isOpen}
      onClose={onClose}
      title="Editar Item da Lista"
      subtitle={title}
      size="md"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-10 items-center justify-center rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            Cancelar
          </button>
          <button
            type="submit"
            form="editar-lista-item-form"
            disabled={updateMutation.isPending}
            className="inline-flex min-h-10 items-center justify-center rounded-lg bg-brand-600 px-4 text-sm font-semibold text-brand-fg transition hover:bg-brand-700 disabled:opacity-50 dark:hover:bg-brand-500"
          >
            {updateMutation.isPending ? 'Salvando...' : 'Salvar Alterações'}
          </button>
        </>
      }
    >
      <form id="editar-lista-item-form" onSubmit={handleSubmit} className="space-y-4">
        {item?.produtoId === null && (
          <div className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800/60 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label
                htmlFor="edit-descricao-livre"
                className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Descrição da peça
              </label>
              <input
                id="edit-descricao-livre"
                type="text"
                value={descricaoLivre}
                onChange={(e) => setDescricaoLivre(e.target.value)}
                className="min-h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
            <div>
              <label
                htmlFor="edit-codigo-livre"
                className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Código / Referência
              </label>
              <input
                id="edit-codigo-livre"
                type="text"
                value={codigoLivre}
                onChange={(e) => setCodigoLivre(e.target.value)}
                className="min-h-10 w-full rounded-lg border border-slate-300 bg-white px-3 font-mono text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
            <div>
              <label
                htmlFor="edit-marca-livre"
                className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Marca
              </label>
              <input
                id="edit-marca-livre"
                type="text"
                value={marcaLivre}
                onChange={(e) => setMarcaLivre(e.target.value)}
                className="min-h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
            <div className="sm:col-span-2">
              <label
                htmlFor="edit-aplicacao-livre"
                className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Aplicação / Veículo
              </label>
              <input
                id="edit-aplicacao-livre"
                type="text"
                value={aplicacaoLivre}
                onChange={(e) => setAplicacaoLivre(e.target.value)}
                className="min-h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="edit-lista-qtd"
              className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Quantidade (opcional)
            </label>
            <input
              id="edit-lista-qtd"
              type="number"
              step="any"
              min="0.0001"
              autoFocus
              value={quantidade}
              onChange={(e) => setQuantidade(e.target.value)}
              placeholder="A definir"
              className="min-h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-900 tabular-nums placeholder:font-normal placeholder:text-slate-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <div className="flex items-end">
            <label className="inline-flex min-h-10 w-full cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-semibold text-slate-800 select-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
              <input
                type="checkbox"
                checked={urgente}
                onChange={(e) => setUrgente(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 accent-red-600"
              />
              <span>Urgente / Encomenda</span>
            </label>
          </div>
        </div>

        <div>
          <label
            htmlFor="edit-lista-obs"
            className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
          >
            Observação (ex.: Cliente aguardando)
          </label>
          <textarea
            id="edit-lista-obs"
            rows={2}
            value={observacao}
            onChange={(e) => setObservacao(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>

        {formError && (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 dark:border-red-900/70 dark:bg-red-950/60 dark:text-red-300"
          >
            {formError}
          </div>
        )}
      </form>
    </ModalDialog>
  );
}
