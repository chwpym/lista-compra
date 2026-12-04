import { Edit3, Power } from 'lucide-react';
import { formatDecimalBr } from '@/lib/formatters';
import type { Produto } from '@/types/produtos';

interface ProdutosTableProps {
  items: Produto[];
  isUpdatingStatus: boolean;
  onEdit: (id: string) => void;
  onToggleStatus: (id: string, ativo: boolean) => void;
}

export function ProdutosTable({
  items,
  isUpdatingStatus,
  onEdit,
  onToggleStatus,
}: ProdutosTableProps) {
  return (
    <div
      tabIndex={0}
      role="region"
      aria-label="Tabela de produtos"
      className="hidden overflow-x-auto md:block"
    >
      <table className="w-full border-collapse text-left text-sm">
        <thead className="sticky top-0 border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600 dark:border-slate-800 dark:bg-slate-800/80 dark:text-slate-300">
          <tr>
            <th className="px-4 py-3">Código ERP</th>
            <th className="px-4 py-3">Marca</th>
            <th className="px-4 py-3">Descrição / Aplicação</th>
            <th className="px-4 py-3 text-center">UN</th>
            <th className="px-4 py-3 text-right">Estoque ERP</th>
            <th className="px-4 py-3 text-center">Fornecedores</th>
            <th className="px-4 py-3 text-right">Ações</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
          {items.map((produto) => {
            const fornecedoresCount = produto._count?.fornecedores ?? 0;
            return (
              <tr
                key={produto.id}
                className={`transition hover:bg-slate-50/80 dark:hover:bg-slate-800/50 ${
                  !produto.ativo ? 'bg-slate-50/60 opacity-70 dark:bg-slate-900/50' : ''
                }`}
              >
                <td className="whitespace-nowrap px-4 py-3">
                  {produto.codigoErp ? (
                    <span className="font-mono text-xs font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                      {produto.codigoErp}
                    </span>
                  ) : (
                    <span className="inline-flex items-center rounded-md border border-orange-200 bg-orange-100 px-2 py-0.5 text-xs font-semibold text-orange-800 dark:border-orange-800 dark:bg-orange-950/60 dark:text-orange-300">
                      Sem ERP
                    </span>
                  )}
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {produto.marca || '—'}
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <p className="font-semibold text-slate-900 dark:text-slate-100">
                      {produto.descricao}
                    </p>
                    {!produto.ativo && (
                      <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                        Inativo
                      </span>
                    )}
                  </div>
                  {(produto.aplicacao || produto.codigoFabricante) && (
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {produto.aplicacao}
                      {produto.aplicacao && produto.codigoFabricante ? ' • ' : ''}
                      {produto.codigoFabricante ? (
                        <span className="tabular-nums">Fab.: {produto.codigoFabricante}</span>
                      ) : (
                        ''
                      )}
                    </p>
                  )}
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-center font-mono text-xs text-slate-700 dark:text-slate-300">
                  {produto.unidade}
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-right font-mono text-xs tabular-nums">
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    {formatDecimalBr(produto.estoqueErp, 3)}
                  </span>
                  {produto.estoqueMinimo !== null && produto.estoqueMinimo > 0 && (
                    <span
                      className={`mt-0.5 block text-[11px] font-semibold ${
                        (produto.estoqueErp ?? 0) <= produto.estoqueMinimo
                          ? 'text-amber-700 dark:text-amber-400'
                          : 'text-slate-400 dark:text-slate-500'
                      }`}
                    >
                      Mín.: {formatDecimalBr(produto.estoqueMinimo, 3)}
                    </span>
                  )}
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-center">
                  <button
                    type="button"
                    onClick={() => onEdit(produto.id)}
                    title="Gerenciar códigos por fornecedor"
                    className={`inline-flex min-h-7 min-w-8 items-center justify-center rounded-full px-2.5 text-xs font-bold tabular-nums transition ${
                      fornecedoresCount > 0
                        ? 'bg-amber-100 text-amber-900 hover:bg-amber-200 dark:bg-amber-950/70 dark:text-amber-300 dark:hover:bg-amber-950'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                    }`}
                  >
                    {fornecedoresCount}
                  </button>
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-right">
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onEdit(produto.id)}
                      className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                    >
                      <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Editar</span>
                    </button>
                    <button
                      type="button"
                      disabled={isUpdatingStatus}
                      onClick={() => onToggleStatus(produto.id, !produto.ativo)}
                      aria-label={produto.ativo ? 'Inativar produto' : 'Ativar produto'}
                      title={produto.ativo ? 'Inativar' : 'Ativar'}
                      className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border transition ${
                        produto.ativo
                          ? 'border-slate-200 bg-white text-slate-500 hover:border-red-200 hover:bg-red-50 hover:text-red-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400 dark:hover:border-red-900 dark:hover:bg-red-950/60 dark:hover:text-red-300'
                          : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300 dark:hover:bg-emerald-950'
                      }`}
                    >
                      <Power className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
