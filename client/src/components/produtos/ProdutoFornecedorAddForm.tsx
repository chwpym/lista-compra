import type { FormEvent } from 'react';
import { Plus } from 'lucide-react';
import {
  FornecedorAutocomplete,
  type SelectedFornecedor,
} from '@/components/FornecedorAutocomplete';

interface ProdutoFornecedorAddFormProps {
  codigoFornecedor: string;
  onCodigoFornecedorChange: (value: string) => void;
  selectedFornecedor: SelectedFornecedor | null;
  onSelectFornecedor: (forn: SelectedFornecedor | null) => void;
  fatorConversao: string;
  onFatorConversaoChange: (value: string) => void;
  formError: string | null;
  isSubmitting: boolean;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}

export function ProdutoFornecedorAddForm({
  codigoFornecedor,
  onCodigoFornecedorChange,
  selectedFornecedor,
  onSelectFornecedor,
  fatorConversao,
  onFatorConversaoChange,
  formError,
  isSubmitting,
  onSubmit,
}: ProdutoFornecedorAddFormProps) {
  return (
    <form
      onSubmit={onSubmit}
      className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-700 dark:bg-slate-800/60 sm:p-4"
    >
      <p className="mb-3 text-xs font-bold uppercase tracking-wide text-slate-700 dark:text-slate-300">
        Incluir Código por Fornecedor
      </p>

      {formError && (
        <div
          role="alert"
          className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700 dark:border-red-900/70 dark:bg-red-950/60 dark:text-red-300"
        >
          {formError}
        </div>
      )}

      <div className="grid gap-3 md:grid-cols-[minmax(0,11rem)_1fr_5.5rem_auto] md:items-end">
        <div>
          <label
            htmlFor="novo-codigo-fornecedor"
            className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
          >
            Código no Fornecedor
          </label>
          <input
            id="novo-codigo-fornecedor"
            type="text"
            value={codigoFornecedor}
            onChange={(event) => onCodigoFornecedorChange(event.target.value)}
            placeholder="Ex.: OC506"
            className="min-h-10 w-full rounded-lg border border-slate-300 bg-white px-3 font-mono text-sm text-slate-900 tabular-nums dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>

        <div>
          <span className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Fornecedor
          </span>
          <FornecedorAutocomplete
            value={selectedFornecedor}
            onSelect={onSelectFornecedor}
          />
        </div>

        <div>
          <label
            htmlFor="novo-fator-conversao"
            className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
          >
            Fator
          </label>
          <input
            id="novo-fator-conversao"
            type="text"
            inputMode="decimal"
            value={fatorConversao}
            onChange={(event) => onFatorConversaoChange(event.target.value)}
            className="min-h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-right font-mono text-sm text-slate-900 tabular-nums dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg bg-brand-600 px-4 text-sm font-semibold text-brand-fg shadow-xs transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60 dark:hover:bg-brand-500"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>{isSubmitting ? 'Incluindo...' : 'Incluir'}</span>
        </button>
      </div>
    </form>
  );
}
