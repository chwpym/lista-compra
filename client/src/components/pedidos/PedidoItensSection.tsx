import { Flame, Plus, Trash2 } from 'lucide-react';
import { PedidoAdicionarItemForm } from '@/components/pedidos/PedidoAdicionarItemForm';
import { PedidoItemStatusBadge } from '@/components/pedidos/PedidoStatusBadges';
import { formatCurrencyBr, formatDecimalBr } from '@/lib/formatters';
import type { PedidoDetalhe } from '@/types/pedidos';

interface PedidoItensSectionProps {
  pedido: PedidoDetalhe;
  showAddItem: boolean;
  onToggleAddItem: () => void;
  isAddingItem: boolean;
  isRemovingItem: boolean;
  onAddItemError: (message: string) => void;
  onSubmitAddItem: (payload: {
    produtoId: string | null;
    descricao: string | null;
    codigo: string | null;
    marca: string | null;
    quantidadePedida: number;
    valorUnitario: number | null;
  }) => void;
  onRemoveItem: (itemId: string) => void;
}

export function PedidoItensSection({
  pedido,
  showAddItem,
  onToggleAddItem,
  isAddingItem,
  isRemovingItem,
  onAddItemError,
  onSubmitAddItem,
  onRemoveItem,
}: PedidoItensSectionProps) {
  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900 print:border-slate-300 print:bg-white print:text-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-3 dark:border-slate-800 print:border-slate-300">
        <h3 className="text-sm font-bold text-slate-900 tabular-nums dark:text-slate-100 print:text-slate-900">
          Itens do Pedido ({pedido.itens.length})
        </h3>

        {pedido.podeCancelar && (
          <button
            type="button"
            onClick={onToggleAddItem}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 print:hidden"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{showAddItem ? 'Fechar inclusão' : 'Adicionar item'}</span>
          </button>
        )}
      </div>

      {showAddItem && pedido.podeCancelar && (
        <PedidoAdicionarItemForm
          isSubmitting={isAddingItem}
          onError={onAddItemError}
          onSubmitItem={onSubmitAddItem}
        />
      )}

      {/* Desktop table */}
      <div
        tabIndex={0}
        role="region"
        aria-label="Itens do pedido"
        className="hidden overflow-x-auto md:block print:block"
      >
        <table className="w-full border-collapse text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600 dark:border-slate-800 dark:bg-slate-800/80 dark:text-slate-300 print:border-slate-300 print:bg-slate-100 print:text-slate-800">
            <tr>
              <th className="px-4 py-3">Produto / Descrição</th>
              <th className="px-4 py-3 text-right">Qtd. Pedida</th>
              <th className="px-4 py-3 text-right">Qtd. Recebida</th>
              <th className="px-4 py-3 text-right">Saldo Faltante</th>
              <th className="px-4 py-3 text-right">Valor Unit.</th>
              <th className="px-4 py-3">Status</th>
              {pedido.podeCancelar && pedido.itens.length > 1 && (
                <th className="px-4 py-3 text-right print:hidden">Ações</th>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800 print:divide-slate-200">
            {pedido.itens.map((item) => {
              const isUrgente = item.listaCompraOrigem.some((l) => l.urgente);
              return (
                <tr
                  key={item.id}
                  className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50 print:hover:bg-transparent"
                >
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {isUrgente && (
                        <span className="inline-flex items-center gap-0.5 rounded bg-red-600 px-1.5 py-0.5 text-[10px] font-bold uppercase text-white">
                          <Flame className="h-2.5 w-2.5" aria-hidden="true" />
                          Urgente
                        </span>
                      )}
                      <span className="font-semibold text-slate-900 dark:text-slate-100 print:text-slate-900">
                        {item.descricaoSnapshot}
                      </span>
                    </div>
                    {(item.vinculoFornecedor?.codigoFornecedor ||
                      item.listaCompraOrigem.some((l) => l.observacao)) && (
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 print:text-slate-600">
                        {item.vinculoFornecedor?.codigoFornecedor && (
                          <span>
                            Cód. Fornecedor:{' '}
                            <strong className="font-mono tabular-nums">
                              {item.vinculoFornecedor.codigoFornecedor}
                            </strong>
                          </span>
                        )}
                        {item.vinculoFornecedor?.codigoFornecedor &&
                          item.listaCompraOrigem.some((l) => l.observacao) &&
                          ' • '}
                        {item.listaCompraOrigem
                          .map((l) => l.observacao)
                          .filter(Boolean)
                          .join('; ')}
                      </p>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right font-mono font-semibold text-slate-900 tabular-nums dark:text-slate-100 print:text-slate-900">
                    {formatDecimalBr(item.quantidadePedida, 3)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right font-mono text-slate-700 tabular-nums dark:text-slate-300 print:text-slate-800">
                    {formatDecimalBr(item.quantidadeRecebida, 3)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right font-mono font-bold text-slate-900 tabular-nums dark:text-slate-100 print:text-slate-900">
                    {formatDecimalBr(item.saldoFaltante, 3)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right font-mono text-xs text-slate-700 tabular-nums dark:text-slate-300 print:text-slate-800">
                    {formatCurrencyBr(item.valorUnitario)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">
                    <PedidoItemStatusBadge status={item.status} />
                  </td>
                  {pedido.podeCancelar && pedido.itens.length > 1 && (
                    <td className="whitespace-nowrap px-4 py-3 text-right print:hidden">
                      <button
                        type="button"
                        disabled={isRemovingItem}
                        onClick={() => onRemoveItem(item.id)}
                        aria-label={`Remover ${item.descricaoSnapshot} do pedido`}
                        title="Remover item (devolve à lista se tiver origem)"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:border-red-200 hover:bg-red-50 hover:text-red-700 disabled:opacity-50 dark:border-slate-700 dark:text-slate-400 dark:hover:border-red-900 dark:hover:bg-red-950/60 dark:hover:text-red-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile cards */}
      <ul className="divide-y divide-slate-200 dark:divide-slate-800 md:hidden print:hidden">
        {pedido.itens.map((item) => (
          <li key={item.id} className="space-y-2 p-4">
            <div className="flex items-start justify-between gap-2">
              <p className="font-semibold text-slate-900 dark:text-slate-100">
                {item.descricaoSnapshot}
              </p>
              <PedidoItemStatusBadge status={item.status} />
            </div>

            {item.vinculoFornecedor?.codigoFornecedor && (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Cód. Fornecedor:{' '}
                <strong className="font-mono tabular-nums">
                  {item.vinculoFornecedor.codigoFornecedor}
                </strong>
              </p>
            )}

            <div className="grid grid-cols-3 gap-2 rounded-lg bg-slate-50 p-2.5 text-center text-xs tabular-nums dark:bg-slate-800/70">
              <div>
                <p className="text-slate-500 dark:text-slate-400">Pedida</p>
                <p className="font-mono font-bold text-slate-900 dark:text-slate-100">
                  {formatDecimalBr(item.quantidadePedida, 3)}
                </p>
              </div>
              <div>
                <p className="text-slate-500 dark:text-slate-400">Recebida</p>
                <p className="font-mono font-semibold text-slate-700 dark:text-slate-300">
                  {formatDecimalBr(item.quantidadeRecebida, 3)}
                </p>
              </div>
              <div>
                <p className="text-slate-500 dark:text-slate-400">Saldo</p>
                <p className="font-mono font-bold text-amber-800 dark:text-amber-300">
                  {formatDecimalBr(item.saldoFaltante, 3)}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
              <span>
                Valor unit.:{' '}
                <strong className="font-mono text-slate-900 tabular-nums dark:text-slate-100">
                  {formatCurrencyBr(item.valorUnitario)}
                </strong>
              </span>
              {pedido.podeCancelar && pedido.itens.length > 1 && (
                <button
                  type="button"
                  disabled={isRemovingItem}
                  onClick={() => onRemoveItem(item.id)}
                  className="inline-flex items-center gap-1 font-semibold text-red-700 dark:text-red-400"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Remover</span>
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
