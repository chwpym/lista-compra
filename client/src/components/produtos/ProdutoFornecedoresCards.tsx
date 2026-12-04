import { Edit3, Trash2 } from 'lucide-react';
import {
  formatCurrencyBr,
  formatDateBr,
  formatDecimalBr,
} from '@/lib/formatters';
import type { ProdutoFornecedor } from '@/types/produtos';

interface ProdutoFornecedoresCardsProps {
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

export function ProdutoFornecedoresCards({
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
}: ProdutoFornecedoresCardsProps) {
  return (
    <ul className="divide-y divide-slate-200 dark:divide-slate-800 md:hidden">
      {fornecedores.map((vinculo) => {
        const isEditing = editingId === vinculo.id;
        const isConfirmingDelete = confirmDeleteId === vinculo.id;

        return (
          <li key={vinculo.id} className="space-y-2 p-3.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-mono text-xs font-bold text-slate-900 tabular-nums dark:text-slate-100">
                  {vinculo.codigoFornecedor}
                </p>
                <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                  {vinculo.fornecedor.nomeFantasia || vinculo.fornecedor.razaoSocial}
                </p>
              </div>
              <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700 tabular-nums dark:bg-slate-800 dark:text-slate-300">
                Fator {formatDecimalBr(vinculo.fatorConversao, 4)}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 text-xs text-slate-600 tabular-nums dark:text-slate-400">
              <div>
                <span className="block text-[10px] uppercase text-slate-400 dark:text-slate-500">
                  Últ. Compra
                </span>
                {formatDateBr(vinculo.dataUltimaCompra)}
              </div>
              <div>
                <span className="block text-[10px] uppercase text-slate-400 dark:text-slate-500">
                  Últ. Entrada
                </span>
                {formatDateBr(vinculo.dataUltimaEntrada)}
              </div>
              <div>
                <span className="block text-[10px] uppercase text-slate-400 dark:text-slate-500">
                  Valor Compra
                </span>
                {formatCurrencyBr(vinculo.ultimoValorCompra)}
              </div>
            </div>

            {isEditing ? (
              <div className="space-y-2 rounded-lg bg-slate-50 p-2.5 dark:bg-slate-800/70">
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={editCodigo}
                    onChange={(event) => onEditCodigoChange(event.target.value)}
                    placeholder="Código"
                    className="min-h-9 rounded border border-slate-300 bg-white px-2.5 font-mono text-xs text-slate-900 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
                  />
                  <input
                    type="text"
                    inputMode="decimal"
                    value={editFator}
                    onChange={(event) => onEditFatorChange(event.target.value)}
                    placeholder="Fator"
                    className="min-h-9 rounded border border-slate-300 bg-white px-2.5 font-mono text-xs text-slate-900 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={isUpdating}
                    onClick={() => onSaveEdit(vinculo.id)}
                    className="min-h-9 flex-1 rounded bg-emerald-600 px-3 text-xs font-semibold text-white"
                  >
                    Salvar
                  </button>
                  <button
                    type="button"
                    onClick={onCancelEdit}
                    className="min-h-9 flex-1 rounded border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200"
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            ) : isConfirmingDelete ? (
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={() => onConfirmDelete(vinculo.id)}
                  className="min-h-9 flex-1 rounded bg-red-600 px-3 text-xs font-semibold text-white"
                >
                  Confirmar Remoção
                </button>
                <button
                  type="button"
                  onClick={() => onRequestDelete(null)}
                  className="min-h-9 flex-1 rounded border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200"
                >
                  Cancelar
                </button>
              </div>
            ) : (
              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => onStartEdit(vinculo)}
                  className="inline-flex min-h-9 flex-1 items-center justify-center gap-1 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Editar</span>
                </button>
                <button
                  type="button"
                  onClick={() => onRequestDelete(vinculo.id)}
                  className="inline-flex min-h-9 flex-1 items-center justify-center gap-1 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-red-700 dark:border-slate-700 dark:bg-slate-800 dark:text-red-400"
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
  );
}
