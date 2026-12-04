import { AlertTriangle } from 'lucide-react';
import { formatDecimalBr } from '@/lib/formatters';
import type { SugestaoReposicaoItem } from '@/types/produtos';

export interface SelectedReposicaoDraft {
  item: SugestaoReposicaoItem;
  quantidade: string;
}

interface SugestoesReposicaoTableProps {
  items: SugestaoReposicaoItem[];
  selectedMap: Record<string, SelectedReposicaoDraft>;
  onToggleItem: (row: SugestaoReposicaoItem) => void;
  onUpdateQty: (produtoId: string, value: string) => void;
}

export function SugestoesReposicaoTable({
  items,
  selectedMap,
  onToggleItem,
  onUpdateQty,
}: SugestoesReposicaoTableProps) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left text-sm">
        <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600 dark:border-slate-800 dark:bg-slate-800/80 dark:text-slate-300">
          <tr>
            <th className="w-10 px-3 py-2.5 text-center">Sel.</th>
            <th className="px-3 py-2.5">Produto</th>
            <th className="px-3 py-2.5 text-right">Atual</th>
            <th className="px-3 py-2.5 text-right">Mínimo</th>
            <th className="px-3 py-2.5">Situação</th>
            <th className="w-32 px-3 py-2.5 text-right">Qtd. Sugerida</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
          {items.map((row) => {
            const draft = selectedMap[row.produto.id];
            const isChecked = Boolean(draft);
            return (
              <tr
                key={row.produto.id}
                className={
                  isChecked
                    ? 'bg-amber-50/60 dark:bg-amber-950/25'
                    : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                }
              >
                <td className="px-3 py-2.5 text-center">
                  <input
                    type="checkbox"
                    checked={isChecked}
                    onChange={() => onToggleItem(row)}
                    aria-label={`Selecionar ${row.produto.descricao}`}
                    className="h-4 w-4 rounded border-slate-300 accent-amber-500"
                  />
                </td>
                <td className="px-3 py-2.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {row.produto.codigoErp && (
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-bold text-slate-800 tabular-nums dark:bg-slate-800 dark:text-slate-200">
                        {row.produto.codigoErp}
                      </span>
                    )}
                    {row.produto.marca && (
                      <span className="rounded border border-slate-200 px-1.5 py-0.5 text-[11px] font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-300">
                        {row.produto.marca}
                      </span>
                    )}
                    <span className="font-semibold text-slate-900 dark:text-slate-100">
                      {row.produto.descricao}
                    </span>
                  </div>
                </td>
                <td className="whitespace-nowrap px-3 py-2.5 text-right font-mono text-xs font-semibold text-red-700 tabular-nums dark:text-red-400">
                  {formatDecimalBr(row.estoqueErp, 3)} {row.produto.unidade}
                </td>
                <td className="whitespace-nowrap px-3 py-2.5 text-right font-mono text-xs font-semibold text-slate-700 tabular-nums dark:text-slate-300">
                  {formatDecimalBr(row.estoqueMinimo, 3)} {row.produto.unidade}
                </td>
                <td className="whitespace-nowrap px-3 py-2.5">
                  <div className="flex flex-wrap gap-1">
                    {row.jaNaLista && (
                      <span className="rounded bg-sky-100 px-2 py-0.5 text-[11px] font-semibold text-sky-900 dark:bg-sky-950/70 dark:text-sky-300">
                        Já na lista
                      </span>
                    )}
                    {row.jaEmPedido && (
                      <span className="rounded bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-900 dark:bg-emerald-950/70 dark:text-emerald-300">
                        Em pedido
                      </span>
                    )}
                    {!row.jaNaLista && !row.jaEmPedido && (
                      <span className="inline-flex items-center gap-1 rounded bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-900 dark:bg-amber-950/60 dark:text-amber-300">
                        <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                        Sem pedido
                      </span>
                    )}
                  </div>
                </td>
                <td className="px-3 py-2.5 text-right">
                  <input
                    type="number"
                    step="any"
                    min="0.0001"
                    disabled={!isChecked}
                    value={draft ? draft.quantidade : String(row.quantidadeSugerida)}
                    onChange={(e) => onUpdateQty(row.produto.id, e.target.value)}
                    aria-label={`Quantidade sugerida para ${row.produto.descricao}`}
                    className="min-h-9 w-24 rounded-lg border border-slate-300 bg-white px-2 text-right font-mono text-xs font-bold text-slate-900 tabular-nums disabled:bg-slate-100 disabled:text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:disabled:bg-slate-800/40 dark:disabled:text-slate-400"
                  />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
