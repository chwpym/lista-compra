import { useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Check, Edit3, Plus, Trash2, X } from 'lucide-react';
import {
  FornecedorAutocomplete,
  type SelectedFornecedor,
} from '@/components/FornecedorAutocomplete';
import { ApiError, apiFetch } from '@/lib/api';
import {
  formatCurrencyBr,
  formatDateBr,
  formatDecimalBr,
  formatDocumento,
} from '@/lib/formatters';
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
  const [selectedFornecedor, setSelectedFornecedor] = useState<SelectedFornecedor | null>(null);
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
      setEditError(error instanceof ApiError ? error.message : 'Erro ao remover vínculo.');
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

    updateMutation.mutate({
      vinculoId,
      codigo: trimmedCode,
      fator: parsedFactor,
    });
  };

  return (
    <div className="space-y-4">
      {editError && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-700"
        >
          {editError}
        </div>
      )}

      {/* Grade de vínculos existentes */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        {fornecedores.length === 0 ? (
          <div className="p-6 text-center text-sm text-slate-500">
            Nenhum código de fornecedor vinculado a esta peça ainda. Use o formulário abaixo para
            vincular o primeiro fornecedor.
          </div>
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full border-collapse text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600">
                  <tr>
                    <th className="px-3 py-2.5">Código no Fornecedor</th>
                    <th className="px-3 py-2.5">Fornecedor</th>
                    <th className="px-3 py-2.5 text-right">Fator Emb.</th>
                    <th className="px-3 py-2.5">Última Compra</th>
                    <th className="px-3 py-2.5">Última Entrada</th>
                    <th className="px-3 py-2.5 text-right">Valor Compra</th>
                    <th className="px-3 py-2.5 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {fornecedores.map((vinculo) => {
                    const isEditing = editingId === vinculo.id;
                    const isConfirmingDelete = confirmDeleteId === vinculo.id;

                    return (
                      <tr key={vinculo.id} className="hover:bg-slate-50/70">
                        <td className="px-3 py-2.5 font-mono text-xs font-semibold text-slate-900">
                          {isEditing ? (
                            <input
                              type="text"
                              value={editCodigo}
                              onChange={(event) => setEditCodigo(event.target.value)}
                              aria-label="Código no fornecedor"
                              className="min-h-9 w-36 rounded border border-slate-300 bg-white px-2 font-mono text-xs"
                            />
                          ) : (
                            vinculo.codigoFornecedor
                          )}
                        </td>
                        <td className="px-3 py-2.5">
                          <p className="font-medium text-slate-900">
                            {vinculo.fornecedor.nomeFantasia || vinculo.fornecedor.razaoSocial}
                          </p>
                          <p className="font-mono text-[11px] text-slate-500">
                            {formatDocumento(vinculo.fornecedor.documento)}
                          </p>
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono text-xs">
                          {isEditing ? (
                            <input
                              type="text"
                              inputMode="decimal"
                              value={editFator}
                              onChange={(event) => setEditFator(event.target.value)}
                              aria-label="Fator de embalagem"
                              className="min-h-9 w-20 rounded border border-slate-300 bg-white px-2 text-right font-mono text-xs"
                            />
                          ) : (
                            formatDecimalBr(vinculo.fatorConversao, 4)
                          )}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5 text-xs text-slate-600">
                          {formatDateBr(vinculo.dataUltimaCompra)}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5 text-xs text-slate-600">
                          {formatDateBr(vinculo.dataUltimaEntrada)}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5 text-right text-xs font-medium text-slate-800">
                          {formatCurrencyBr(vinculo.ultimoValorCompra)}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5 text-right">
                          {isEditing ? (
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                disabled={updateMutation.isPending}
                                onClick={() => saveEdit(vinculo.id)}
                                className="inline-flex min-h-8 items-center gap-1 rounded bg-emerald-600 px-2.5 text-xs font-semibold text-white hover:bg-emerald-500"
                              >
                                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Salvar</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingId(null)}
                                className="inline-flex min-h-8 items-center rounded border border-slate-300 bg-white px-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                              >
                                <X className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            </div>
                          ) : isConfirmingDelete ? (
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                disabled={deleteMutation.isPending}
                                onClick={() => deleteMutation.mutate(vinculo.id)}
                                className="min-h-8 rounded bg-red-600 px-2.5 text-xs font-semibold text-white hover:bg-red-500"
                              >
                                Confirmar
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="min-h-8 rounded border border-slate-300 bg-white px-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                              >
                                Não
                              </button>
                            </div>
                          ) : (
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => startEditing(vinculo)}
                                aria-label={`Editar código ${vinculo.codigoFornecedor}`}
                                className="inline-flex h-8 w-8 items-center justify-center rounded border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                              >
                                <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(vinculo.id)}
                                aria-label={`Remover código ${vinculo.codigoFornecedor}`}
                                className="inline-flex h-8 w-8 items-center justify-center rounded border border-slate-200 bg-white text-slate-600 hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            </div>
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
              {fornecedores.map((vinculo) => {
                const isEditing = editingId === vinculo.id;
                const isConfirmingDelete = confirmDeleteId === vinculo.id;

                return (
                  <li key={vinculo.id} className="space-y-2 p-3.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-mono text-xs font-bold text-slate-900">
                          {vinculo.codigoFornecedor}
                        </p>
                        <p className="text-sm font-semibold text-slate-800">
                          {vinculo.fornecedor.nomeFantasia || vinculo.fornecedor.razaoSocial}
                        </p>
                      </div>
                      <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">
                        Fator {formatDecimalBr(vinculo.fatorConversao, 4)}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2 text-xs text-slate-600">
                      <div>
                        <span className="block text-[10px] uppercase text-slate-400">
                          Últ. Compra
                        </span>
                        {formatDateBr(vinculo.dataUltimaCompra)}
                      </div>
                      <div>
                        <span className="block text-[10px] uppercase text-slate-400">
                          Últ. Entrada
                        </span>
                        {formatDateBr(vinculo.dataUltimaEntrada)}
                      </div>
                      <div>
                        <span className="block text-[10px] uppercase text-slate-400">
                          Valor Compra
                        </span>
                        {formatCurrencyBr(vinculo.ultimoValorCompra)}
                      </div>
                    </div>

                    {isEditing ? (
                      <div className="space-y-2 rounded-lg bg-slate-50 p-2.5">
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="text"
                            value={editCodigo}
                            onChange={(event) => setEditCodigo(event.target.value)}
                            placeholder="Código"
                            className="min-h-9 rounded border border-slate-300 bg-white px-2.5 font-mono text-xs"
                          />
                          <input
                            type="text"
                            inputMode="decimal"
                            value={editFator}
                            onChange={(event) => setEditFator(event.target.value)}
                            placeholder="Fator"
                            className="min-h-9 rounded border border-slate-300 bg-white px-2.5 font-mono text-xs"
                          />
                        </div>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            disabled={updateMutation.isPending}
                            onClick={() => saveEdit(vinculo.id)}
                            className="min-h-9 flex-1 rounded bg-emerald-600 px-3 text-xs font-semibold text-white"
                          >
                            Salvar
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="min-h-9 flex-1 rounded border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700"
                          >
                            Cancelar
                          </button>
                        </div>
                      </div>
                    ) : isConfirmingDelete ? (
                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          disabled={deleteMutation.isPending}
                          onClick={() => deleteMutation.mutate(vinculo.id)}
                          className="min-h-9 flex-1 rounded bg-red-600 px-3 text-xs font-semibold text-white"
                        >
                          Confirmar Remoção
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="min-h-9 flex-1 rounded border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700"
                        >
                          Cancelar
                        </button>
                      </div>
                    ) : (
                      <div className="flex gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => startEditing(vinculo)}
                          className="inline-flex min-h-9 flex-1 items-center justify-center gap-1 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700"
                        >
                          <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Editar</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(vinculo.id)}
                          className="inline-flex min-h-9 flex-1 items-center justify-center gap-1 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-red-700"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Remover</span>
                        </button>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </div>

      {/* Formulário inline de inclusão rápida */}
      <form
        onSubmit={handleInclude}
        className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 sm:p-4"
      >
        <p className="mb-3 text-xs font-bold uppercase tracking-wide text-slate-700">
          Incluir Código por Fornecedor
        </p>

        {formError && (
          <div
            role="alert"
            className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700"
          >
            {formError}
          </div>
        )}

        <div className="grid gap-3 md:grid-cols-[minmax(0,11rem)_1fr_5.5rem_auto] md:items-end">
          <div>
            <label
              htmlFor="novo-codigo-fornecedor"
              className="mb-1 block text-xs font-semibold text-slate-700"
            >
              Código no Fornecedor
            </label>
            <input
              id="novo-codigo-fornecedor"
              type="text"
              value={codigoFornecedor}
              onChange={(event) => {
                setCodigoFornecedor(event.target.value);
                if (formError) setFormError(null);
              }}
              placeholder="Ex.: OC506"
              className="min-h-10 w-full rounded-lg border border-slate-300 bg-white px-3 font-mono text-sm text-slate-900"
            />
          </div>

          <div>
            <span className="mb-1 block text-xs font-semibold text-slate-700">
              Fornecedor
            </span>
            <FornecedorAutocomplete
              value={selectedFornecedor}
              onSelect={(forn) => {
                setSelectedFornecedor(forn);
                if (formError) setFormError(null);
              }}
            />
          </div>

          <div>
            <label
              htmlFor="novo-fator-conversao"
              className="mb-1 block text-xs font-semibold text-slate-700"
            >
              Fator
            </label>
            <input
              id="novo-fator-conversao"
              type="text"
              inputMode="decimal"
              value={fatorConversao}
              onChange={(event) => setFatorConversao(event.target.value)}
              className="min-h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-right font-mono text-sm text-slate-900"
            />
          </div>

          <button
            type="submit"
            disabled={createMutation.isPending}
            className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg bg-amber-500 px-4 text-sm font-semibold text-slate-950 shadow-xs transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>{createMutation.isPending ? 'Incluindo...' : 'Incluir'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
