import { useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { SelectedFornecedor } from '@/components/FornecedorAutocomplete';
import { ProdutoFornecedorAddForm } from '@/components/produtos/ProdutoFornecedorAddForm';
import { ProdutoFornecedoresCards } from '@/components/produtos/ProdutoFornecedoresCards';
import { ProdutoFornecedoresTable } from '@/components/produtos/ProdutoFornecedoresTable';
import { ApiError, apiFetch } from '@/lib/api';
import type { ProdutoFornecedor } from '@/types/produtos';

interface ProdutoFornecedoresTabProps {
  produtoId: string;
  fornecedores: ProdutoFornecedor[];
}

export function ProdutoFornecedoresTab({
  produtoId,
  fornecedores,
}: ProdutoFornecedoresTabProps) {
  const queryClient = useQueryClient();

  const [codigoFornecedor, setCodigoFornecedor] = useState('');
  const [selectedFornecedor, setSelectedFornecedor] = useState<SelectedFornecedor | null>(
    null,
  );
  const [fatorConversao, setFatorConversao] = useState('1');
  const [formError, setFormError] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editCodigo, setEditCodigo] = useState('');
  const [editFator, setEditFator] = useState('1');
  const [editError, setEditError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ['produto', produtoId] });
    void queryClient.invalidateQueries({ queryKey: ['produtos'] });
  };

  const createMutation = useMutation({
    mutationFn: async (payload: {
      fornecedorId: string;
      codigoFornecedor: string;
      fatorConversao: number;
    }) =>
      apiFetch<{ vinculo: ProdutoFornecedor }>(`/api/produtos/${produtoId}/fornecedores`, {
        method: 'POST',
        body: payload,
      }),
    onSuccess: () => {
      setCodigoFornecedor('');
      setSelectedFornecedor(null);
      setFatorConversao('1');
      setFormError(null);
      invalidate();
    },
    onError: (error) => {
      setFormError(
        error instanceof ApiError ? error.message : 'Erro ao vincular fornecedor.',
      );
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({
      vinculoId,
      codigo,
      fator,
    }: {
      vinculoId: string;
      codigo: string;
      fator: number;
    }) =>
      apiFetch<{ vinculo: ProdutoFornecedor }>(
        `/api/produtos/${produtoId}/fornecedores/${vinculoId}`,
        {
          method: 'PUT',
          body: { codigoFornecedor: codigo, fatorConversao: fator },
        },
      ),
    onSuccess: () => {
      setEditingId(null);
      setEditError(null);
      invalidate();
    },
    onError: (error) => {
      setEditError(
        error instanceof ApiError ? error.message : 'Erro ao atualizar vínculo.',
      );
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (vinculoId: string) =>
      apiFetch<{ ok: boolean }>(`/api/produtos/${produtoId}/fornecedores/${vinculoId}`, {
        method: 'DELETE',
      }),
    onSuccess: () => {
      setConfirmDeleteId(null);
      invalidate();
    },
    onError: (error) => {
      setEditError(
        error instanceof ApiError ? error.message : 'Erro ao remover vínculo.',
      );
    },
  });

  const handleInclude = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    const trimmedCode = codigoFornecedor.trim();
    if (!trimmedCode) {
      setFormError('Informe o código do produto no fornecedor.');
      return;
    }

    if (!selectedFornecedor) {
      setFormError('Selecione um fornecedor na busca.');
      return;
    }

    const parsedFactor = Number(fatorConversao.replace(',', '.'));
    if (!Number.isFinite(parsedFactor) || parsedFactor <= 0) {
      setFormError('O fator de embalagem deve ser maior que zero.');
      return;
    }

    createMutation.mutate({
      fornecedorId: selectedFornecedor.id,
      codigoFornecedor: trimmedCode,
      fatorConversao: parsedFactor,
    });
  };

  const startEditing = (vinculo: ProdutoFornecedor) => {
    setEditingId(vinculo.id);
    setEditCodigo(vinculo.codigoFornecedor);
    setEditFator(String(vinculo.fatorConversao));
    setEditError(null);
    setConfirmDeleteId(null);
  };

  const saveEdit = (vinculoId: string) => {
    setEditError(null);
    const trimmedCode = editCodigo.trim();
    if (!trimmedCode) {
      setEditError('Informe o código no fornecedor.');
      return;
    }

    const parsedFactor = Number(editFator.replace(',', '.'));
    if (!Number.isFinite(parsedFactor) || parsedFactor <= 0) {
      setEditError('O fator deve ser maior que zero.');
      return;
    }

    updateMutation.mutate({ vinculoId, codigo: trimmedCode, fator: parsedFactor });
  };

  return (
    <div className="space-y-4">
      {editError && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-700 dark:border-red-900/70 dark:bg-red-950/60 dark:text-red-300"
        >
          {editError}
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900">
        {fornecedores.length === 0 ? (
          <div className="p-6 text-center text-sm text-slate-500 dark:text-slate-400">
            Nenhum código de fornecedor vinculado a esta peça ainda. Use o formulário abaixo para
            vincular o primeiro fornecedor.
          </div>
        ) : (
          <>
            <ProdutoFornecedoresTable
              fornecedores={fornecedores}
              editingId={editingId}
              editCodigo={editCodigo}
              onEditCodigoChange={setEditCodigo}
              editFator={editFator}
              onEditFatorChange={setEditFator}
              confirmDeleteId={confirmDeleteId}
              isUpdating={updateMutation.isPending}
              isDeleting={deleteMutation.isPending}
              onStartEdit={startEditing}
              onSaveEdit={saveEdit}
              onCancelEdit={() => setEditingId(null)}
              onRequestDelete={setConfirmDeleteId}
              onConfirmDelete={(id) => deleteMutation.mutate(id)}
            />

            <ProdutoFornecedoresCards
              fornecedores={fornecedores}
              editingId={editingId}
              editCodigo={editCodigo}
              onEditCodigoChange={setEditCodigo}
              editFator={editFator}
              onEditFatorChange={setEditFator}
              confirmDeleteId={confirmDeleteId}
              isUpdating={updateMutation.isPending}
              isDeleting={deleteMutation.isPending}
              onStartEdit={startEditing}
              onSaveEdit={saveEdit}
              onCancelEdit={() => setEditingId(null)}
              onRequestDelete={setConfirmDeleteId}
              onConfirmDelete={(id) => deleteMutation.mutate(id)}
            />
          </>
        )}
      </div>

      <ProdutoFornecedorAddForm
        codigoFornecedor={codigoFornecedor}
        onCodigoFornecedorChange={(value) => {
          setCodigoFornecedor(value);
          if (formError) setFormError(null);
        }}
        selectedFornecedor={selectedFornecedor}
        onSelectFornecedor={(forn) => {
          setSelectedFornecedor(forn);
          if (formError) setFormError(null);
        }}
        fatorConversao={fatorConversao}
        onFatorConversaoChange={setFatorConversao}
        formError={formError}
        isSubmitting={createMutation.isPending}
        onSubmit={handleInclude}
      />
    </div>
  );
}
