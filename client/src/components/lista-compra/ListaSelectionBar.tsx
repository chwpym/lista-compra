import { ShoppingCart } from 'lucide-react';

interface ListaSelectionBarProps {
  selectedCount: number;
  onClearSelection: () => void;
  onGenerateOrder: () => void;
}

export function ListaSelectionBar({
  selectedCount,
  onClearSelection,
  onGenerateOrder,
}: ListaSelectionBarProps) {
  if (selectedCount === 0) return null;

  return (
    <div
      role="region"
      aria-label="Ações para itens selecionados"
      className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-700 bg-slate-900 px-4 py-3 text-white shadow-2xl dark:border-slate-800 dark:bg-slate-950 lg:left-64"
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm font-semibold">
            <span className="mr-1.5 inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-brand-600 px-2 text-xs font-extrabold text-brand-fg tabular-nums">
              {selectedCount}
            </span>
            {selectedCount === 1 ? 'item selecionado' : 'itens selecionados'}
          </p>

          <button
            type="button"
            onClick={onClearSelection}
            className="text-xs font-semibold text-slate-300 underline hover:text-white"
          >
            Limpar seleção
          </button>
        </div>

        <button
          type="button"
          onClick={onGenerateOrder}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-brand-600 px-5 text-sm font-semibold text-brand-fg shadow-sm transition hover:bg-brand-700 dark:hover:bg-brand-500"
        >
          <ShoppingCart className="h-4 w-4" aria-hidden="true" />
          <span>Gerar Pedido para Fornecedor</span>
        </button>
      </div>
    </div>
  );
}
