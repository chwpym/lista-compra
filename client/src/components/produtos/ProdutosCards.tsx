import { Edit3, Power } from 'lucide-react';
import { formatDecimalBr } from '@/lib/formatters';
import type { Produto } from '@/types/produtos';

interface ProdutosCardsProps {
  items: Produto[];
  isUpdatingStatus: boolean;
  onEdit: (id: string) => void;
  onToggleStatus: (id: string, ativo: boolean) => void;
}

export function ProdutosCards({
  items,
  isUpdatingStatus,
  onEdit,
  onToggleStatus,
}: ProdutosCardsProps) {
  return (
    <ul className="divide-y divide-slate-200 dark:divide-slate-800 md:hidden">
      {items.map((produto) => {
        const fornecedoresCount = produto._count?.fornecedores ?? 0;
        return (
          <li
            key={produto.id}
            className={`space-y-2.5 p-4 ${
              !produto.ativo ? 'bg-slate-50 opacity-75 dark:bg-slate-900/50' : ''
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-0.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  {produto.codigoErp ? (
                    <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs font-bold text-slate-800 tabular-nums dark:bg-slate-800 dark:text-slate-200">
                      {produto.codigoErp}
                    </span>
                  ) : (
                    <span className="rounded border border-orange-200 bg-orange-100 px-2 py-0.5 text-xs font-semibold text-orange-800 dark:border-orange-800 dark:bg-orange-950/60 dark:text-orange-300">
                      Sem ERP
                    </span>
                  )}
                  {produto.marca && (
                    <span className="rounded border border-slate-200 bg-white px-2 py-0.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                      {produto.marca}
                    </span>
                  )}
                </div>
                {produto.codigoFabricante && produto.codigoFabricante !== produto.codigoErp && (
                  <p className="font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
                    Fab.: {produto.codigoFabricante}
                  </p>
                )}
              </div>

              <span className="shrink-0 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-900 tabular-nums dark:bg-amber-950/70 dark:text-amber-300">
                {fornecedoresCount} forn.
              </span>
            </div>

            <div>
              <p className="font-semibold text-slate-900 dark:text-slate-100">
                {produto.descricao}
              </p>
              {produto.aplicacao && (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {produto.aplicacao}
                </p>
              )}
            </div>

            <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
              <span>
                UN:{' '}
                <strong className="text-slate-800 dark:text-slate-200">
                  {produto.unidade}
                </strong>
              </span>
              <span>
                Estoque ERP:{' '}
                <strong className="font-mono text-slate-900 tabular-nums dark:text-slate-100">
                  {formatDecimalBr(produto.estoqueErp, 3)}
                </strong>
                {produto.estoqueMinimo !== null && produto.estoqueMinimo > 0 && (
                  <span
                    className={`ml-1.5 font-mono font-semibold tabular-nums ${
                      (produto.estoqueErp ?? 0) <= produto.estoqueMinimo
                        ? 'text-amber-700 dark:text-amber-400'
                        : 'text-slate-400 dark:text-slate-500'
                    }`}
                  >
                    (Mín.: {formatDecimalBr(produto.estoqueMinimo, 3)})
                  </span>
                )}
              </span>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => onEdit(produto.id)}
                className="inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Editar / Fornecedores</span>
              </button>
              <button
                type="button"
                disabled={isUpdatingStatus}
                onClick={() => onToggleStatus(produto.id, !produto.ativo)}
                className={`inline-flex min-h-10 items-center justify-center gap-1 rounded-lg border px-3 text-xs font-semibold ${
                  produto.ativo
                    ? 'border-slate-300 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                    : 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                }`}
              >
                <Power className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{produto.ativo ? 'Inativar' : 'Ativar'}</span>
              </button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
