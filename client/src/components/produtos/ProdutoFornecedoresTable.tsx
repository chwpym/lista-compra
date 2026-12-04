import { Check, Edit3, Trash2, X } from 'lucide-react';
import {
  formatCurrencyBr,
  formatDateBr,
  formatDecimalBr,
  formatDocumento,
} from '@/lib/formatters';
import type { ProdutoFornecedor } from '@/types/produtos';

interface ProdutoFornecedoresTableProps {
  fornecedores: ProdutoFornecedor[];
  editingId: string | null;
  editCodigo: string;
  onEditCodigoChange: (value: string) => void;
  editFator: string;
  onEditFatorChange: (value: string) => void;
  confirmDeleteId: string | null;
  isUpdating: boolean;
  isDeleting: boolean;
  onStartEdit: (vinculo: ProdutoFornecedor) => void;
  onSaveEdit: (vinculoId: string) => void;
  onCancelEdit: () => void;
  onRequestDelete: (id: string | null) => void;
  onConfirmDelete: (id: string) => void;
}

export function ProdutoFornecedoresTable({
  fornecedores,
  editingId,
  editCodigo,
  onEditCodigoChange,
  editFator,
  onEditFatorChange,
  confirmDeleteId,
  isUpdating,
  isDeleting,
  onStartEdit,
  onSaveEdit,
  onCancelEdit,
  onRequestDelete,
  onConfirmDelete,
}: ProdutoFornecedoresTableProps) {
  return (
    <div className="hidden overflow-x-auto md:block">
      <table className="w-full border-collapse text-left text-sm">
        <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600 dark:border-slate-800 dark:bg-slate-800/80 dark:text-slate-300">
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
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
          {fornecedores.map((vinculo) => {
            const isEditing = editingId === vinculo.id;
            const isConfirmingDelete = confirmDeleteId === vinculo.id;

            return (
              <tr key={vinculo.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50">
                <td className="px-3 py-2.5 font-mono text-xs font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                  {isEditing ? (
                    <input
                      type="text"
                      value={editCodigo}
                      onChange={(event) => onEditCodigoChange(event.target.value)}
                      aria-label="Código no fornecedor"
                      className="min-h-9 w-36 rounded border border-slate-300 bg-white px-2 font-mono text-xs text-slate-900 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
                    />
                  ) : (
                    vinculo.codigoFornecedor
                  )}
                </td>
                <td className="px-3 py-2.5">
                  <p className="font-medium text-slate-900 dark:text-slate-100">
                    {vinculo.fornecedor.nomeFantasia || vinculo.fornecedor.razaoSocial}
                  </p>
                  <p className="font-mono text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                    {formatDocumento(vinculo.fornecedor.documento)}
                  </p>
                </td>
                <td className="px-3 py-2.5 text-right font-mono text-xs tabular-nums dark:text-slate-200">
                  {isEditing ? (
                    <input
                      type="text"
                      inputMode="decimal"
                      value={editFator}
                      onChange={(event) => onEditFatorChange(event.target.value)}
                      aria-label="Fator de embalagem"
                      className="min-h-9 w-20 rounded border border-slate-300 bg-white px-2 text-right font-mono text-xs text-slate-900 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
                    />
                  ) : (
                    formatDecimalBr(vinculo.fatorConversao, 4)
                  )}
                </td>
                <td className="whitespace-nowrap px-3 py-2.5 text-xs text-slate-600 tabular-nums dark:text-slate-400">
                  {formatDateBr(vinculo.dataUltimaCompra)}
                </td>
                <td className="whitespace-nowrap px-3 py-2.5 text-xs text-slate-600 tabular-nums dark:text-slate-400">
                  {formatDateBr(vinculo.dataUltimaEntrada)}
                </td>
                <td className="whitespace-nowrap px-3 py-2.5 text-right text-xs font-medium text-slate-800 tabular-nums dark:text-slate-200">
                  {formatCurrencyBr(vinculo.ultimoValorCompra)}
                </td>
                <td className="whitespace-nowrap px-3 py-2.5 text-right">
                  {isEditing ? (
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        disabled={isUpdating}
                        onClick={() => onSaveEdit(vinculo.id)}
                        className="inline-flex min-h-8 items-center gap-1 rounded bg-emerald-600 px-2.5 text-xs font-semibold text-white hover:bg-emerald-500"
                      >
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Salvar</span>
                      </button>
                      <button
                        type="button"
                        onClick={onCancelEdit}
                        className="inline-flex min-h-8 items-center rounded border border-slate-300 bg-white px-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  ) : isConfirmingDelete ? (
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        disabled={isDeleting}
                        onClick={() => onConfirmDelete(vinculo.id)}
                        className="min-h-8 rounded bg-red-600 px-2.5 text-xs font-semibold text-white hover:bg-red-500"
                      >
                        Confirmar
                      </button>
                      <button
                        type="button"
                        onClick={() => onRequestDelete(null)}
                        className="min-h-8 rounded border border-slate-300 bg-white px-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                      >
                        Não
                      </button>
                    </div>
                  ) : (
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onStartEdit(vinculo)}
                        aria-label={`Editar código ${vinculo.codigoFornecedor}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white"
                      >
                        <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onRequestDelete(vinculo.id)}
                        aria-label={`Remover código ${vinculo.codigoFornecedor}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded border border-slate-200 bg-white text-slate-600 hover:border-red-200 hover:bg-red-50 hover:text-red-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-red-900 dark:hover:bg-red-950/60 dark:hover:text-red-300"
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
  );
}
