import { Trash2 } from 'lucide-react';
import { formatDecimalBr } from '@/lib/formatters';
import type { Produto } from '@/types/produtos';

export interface SelectedProdutoDraft {
  produto: Produto;
  quantidade: string;
  urgente: boolean;
  observacao: string;
}

interface SelecionarProdutosListaProps {
  items: Produto[];
  selectedMap: Record<string, SelectedProdutoDraft>;
  onToggleProduto: (produto: Produto) => void;
  onUpdateDraft: (
    produtoId: string,
    patch: Partial<Pick<SelectedProdutoDraft, 'quantidade' | 'urgente' | 'observacao'>>,
  ) => void;
}

export function SelecionarProdutosLista({
  items,
  selectedMap,
  onToggleProduto,
  onUpdateDraft,
}: SelecionarProdutosListaProps) {
  const selectedEntries = Object.values(selectedMap);
  const currentPageIds = new Set(items.map((p) => p.id));
  const otherSelected = selectedEntries.filter((e) => !currentPageIds.has(e.produto.id));

  return (
    <div className="space-y-3">
      {otherSelected.length > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-3 py-2 dark:border-amber-800/70 dark:bg-amber-950/30">
          <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wide text-amber-900 dark:text-amber-300">
            Selecionados de outras buscas/páginas ({otherSelected.length})
          </p>
          <div className="flex flex-wrap gap-1.5">
            {otherSelected.map(({ produto, quantidade, urgente }) => (
              <span
                key={produto.id}
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-white px-2 py-1 text-xs font-medium text-slate-800 dark:border-amber-700/70 dark:bg-slate-900 dark:text-slate-200"
              >
                <span className="max-w-52 truncate font-semibold">{produto.descricao}</span>
                <span className="text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                  ({quantidade.trim() ? `${quantidade} ${produto.unidade}` : 'A definir'})
                </span>
                {urgente && (
                  <span className="rounded bg-red-100 px-1 text-[10px] font-bold text-red-700 dark:bg-red-950/70 dark:text-red-300">
                    Urg.
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => onToggleProduto(produto)}
                  aria-label={`Remover ${produto.descricao} da seleção`}
                  className="text-slate-400 hover:text-red-600 dark:hover:text-red-400"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="hidden overflow-x-auto md:block">
        <table className="w-full border-collapse text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600 dark:border-slate-800 dark:bg-slate-800/80 dark:text-slate-300">
            <tr>
              <th className="w-10 px-3 py-2.5 text-center">Sel.</th>
              <th className="px-3 py-2.5">Peça / Descrição</th>
              <th className="px-3 py-2.5 text-right">Estoque</th>
              <th className="w-28 px-3 py-2.5">Qtd.</th>
              <th className="w-24 px-3 py-2.5 text-center">Urgente</th>
              <th className="w-44 px-3 py-2.5">Observação</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {items.map((produto) => {
              const draft = selectedMap[produto.id];
              const isChecked = Boolean(draft);
              return (
                <tr
                  key={produto.id}
                  className={
                    isChecked
                      ? 'bg-amber-50/70 dark:bg-amber-950/25'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                  }
                >
                  <td className="px-3 py-2.5 text-center">
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => onToggleProduto(produto)}
                      aria-label={`Selecionar ${produto.descricao}`}
                      className="h-4 w-4 rounded border-slate-300 accent-amber-500"
                    />
                  </td>
                  <td className="px-3 py-2.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {produto.codigoErp ? (
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-bold text-slate-800 tabular-nums dark:bg-slate-800 dark:text-slate-200">
                          {produto.codigoErp}
                        </span>
                      ) : (
                        <span className="rounded bg-orange-100 px-1.5 py-0.5 text-[11px] font-semibold text-orange-800 dark:bg-orange-950/70 dark:text-orange-300">
                          Sem ERP
                        </span>
                      )}
                      {produto.marca && (
                        <span className="rounded border border-slate-200 px-1.5 py-0.5 text-[11px] font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-300">
                          {produto.marca}
                        </span>
                      )}
                      <span className="font-semibold text-slate-900 dark:text-slate-100">
                        {produto.descricao}
                      </span>
                    </div>
                    {(produto.codigoFabricante || produto.aplicacao) && (
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        {produto.codigoFabricante ? `Fab.: ${produto.codigoFabricante}` : ''}
                        {produto.codigoFabricante && produto.aplicacao ? ' • ' : ''}
                        {produto.aplicacao ?? ''}
                      </p>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2.5 text-right font-mono text-xs text-slate-700 tabular-nums dark:text-slate-300">
                    {formatDecimalBr(produto.estoqueErp, 2)} {produto.unidade}
                  </td>
                  <td className="px-3 py-2.5">
                    <input
                      type="number"
                      step="any"
                      min="0.0001"
                      disabled={!isChecked}
                      value={draft?.quantidade ?? ''}
                      onChange={(e) => onUpdateDraft(produto.id, { quantidade: e.target.value })}
                      placeholder="A definir"
                      aria-label={`Quantidade para ${produto.descricao}`}
                      className="min-h-9 w-full rounded-lg border border-slate-300 bg-white px-2 text-xs font-semibold text-slate-900 tabular-nums placeholder:font-normal placeholder:text-slate-400 disabled:bg-slate-100 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:disabled:bg-slate-800/40"
                    />
                  </td>
                  <td className="px-3 py-2.5 text-center">
                    <input
                      type="checkbox"
                      disabled={!isChecked}
                      checked={draft?.urgente ?? false}
                      onChange={(e) => onUpdateDraft(produto.id, { urgente: e.target.checked })}
                      aria-label={`Marcar ${produto.descricao} como urgente`}
                      className="h-4 w-4 rounded border-slate-300 accent-red-600 disabled:opacity-40"
                    />
                  </td>
                  <td className="px-3 py-2.5">
                    <input
                      type="text"
                      disabled={!isChecked}
                      value={draft?.observacao ?? ''}
                      onChange={(e) => onUpdateDraft(produto.id, { observacao: e.target.value })}
                      placeholder="Opcional"
                      aria-label={`Observação para ${produto.descricao}`}
                      className="min-h-9 w-full rounded-lg border border-slate-300 bg-white px-2 text-xs text-slate-900 placeholder:text-slate-400 disabled:bg-slate-100 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:disabled:bg-slate-800/40"
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <ul className="divide-y divide-slate-200 dark:divide-slate-800 md:hidden">
        {items.map((produto) => {
          const draft = selectedMap[produto.id];
          const isChecked = Boolean(draft);
          return (
            <li
              key={produto.id}
              className={`space-y-2 p-3 ${isChecked ? 'bg-amber-50/60 dark:bg-amber-950/25' : ''}`}
            >
              <label className="flex cursor-pointer items-start gap-2.5">
                <input
                  type="checkbox"
                  checked={isChecked}
                  onChange={() => onToggleProduto(produto)}
                  className="mt-1 h-4 w-4 shrink-0 rounded border-slate-300 accent-amber-500"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {produto.codigoErp && (
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-bold text-slate-800 tabular-nums dark:bg-slate-800 dark:text-slate-200">
                        {produto.codigoErp}
                      </span>
                    )}
                    {produto.marca && (
                      <span className="rounded border border-slate-200 px-1.5 py-0.5 text-[11px] font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-300">
                        {produto.marca}
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {produto.descricao}
                  </p>
                  <p className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
                    Est.: {formatDecimalBr(produto.estoqueErp, 2)} {produto.unidade}
                    {produto.aplicacao ? ` • ${produto.aplicacao}` : ''}
                  </p>
                </div>
              </label>

              {isChecked && draft && (
                <div className="grid grid-cols-2 gap-2 pl-6">
                  <input
                    type="number"
                    step="any"
                    min="0.0001"
                    value={draft.quantidade}
                    onChange={(e) => onUpdateDraft(produto.id, { quantidade: e.target.value })}
                    placeholder="Qtd. (A definir)"
                    className="min-h-9 rounded-lg border border-slate-300 bg-white px-2 text-xs font-semibold text-slate-900 tabular-nums dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                  <label className="inline-flex min-h-9 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2 text-xs font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                    <input
                      type="checkbox"
                      checked={draft.urgente}
                      onChange={(e) => onUpdateDraft(produto.id, { urgente: e.target.checked })}
                      className="h-4 w-4 rounded border-slate-300 accent-red-600"
                    />
                    <span>Urgente</span>
                  </label>
                  <input
                    type="text"
                    value={draft.observacao}
                    onChange={(e) => onUpdateDraft(produto.id, { observacao: e.target.value })}
                    placeholder="Observação (opcional)"
                    className="col-span-2 min-h-9 rounded-lg border border-slate-300 bg-white px-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
