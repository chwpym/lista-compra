import { Link } from 'react-router-dom';
import { Eye } from 'lucide-react';
import {
  PedidoProgressBar,
  PedidoStatusBadge,
} from '@/components/pedidos/PedidoStatusBadges';
import { formatCurrencyBr, formatDateTimeBr } from '@/lib/formatters';
import type { PedidoListItem } from '@/types/pedidos';

export function PedidosTable({ items }: { items: PedidoListItem[] }) {
  return (
    <div
      tabIndex={0}
      role="region"
      aria-label="Tabela de pedidos de compra"
      className="hidden overflow-x-auto md:block"
    >
      <table className="w-full border-collapse text-left text-sm">
        <thead className="sticky top-0 border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600 dark:border-slate-800 dark:bg-slate-800/80 dark:text-slate-300">
          <tr>
            <th className="px-4 py-3">Nº Pedido</th>
            <th className="px-4 py-3">Fornecedor</th>
            <th className="px-4 py-3 text-center">Qtd. Itens</th>
            <th className="px-4 py-3">Progresso de Recebimento</th>
            <th className="px-4 py-3">Criado por / Data</th>
            <th className="px-4 py-3">Status</th>
            <th className="px-4 py-3 text-right">Ações</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
          {items.map((pedido) => {
            const fornecedorLabel =
              pedido.fornecedor.nomeFantasia || pedido.fornecedor.razaoSocial;
            return (
              <tr
                key={pedido.id}
                className="transition hover:bg-slate-50/80 dark:hover:bg-slate-800/50"
              >
                <td className="whitespace-nowrap px-4 py-3">
                  <Link
                    to={`/pedidos/${pedido.id}`}
                    className="inline-flex items-center rounded-md bg-slate-900 px-2.5 py-1 font-mono text-xs font-bold text-white tabular-nums hover:bg-slate-700 dark:bg-slate-700 dark:hover:bg-slate-600"
                  >
                    #{pedido.numero}
                  </Link>
                </td>
                <td className="px-4 py-3">
                  <p className="font-semibold text-slate-900 dark:text-slate-100">
                    {fornecedorLabel}
                  </p>
                  {pedido.fornecedor.nomeFantasia && (
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {pedido.fornecedor.razaoSocial}
                    </p>
                  )}
                  {pedido.observacao && (
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      Obs.: {pedido.observacao}
                    </p>
                  )}
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-center">
                  <span className="inline-flex min-w-7 items-center justify-center rounded-full bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-800 tabular-nums dark:bg-slate-800 dark:text-slate-200">
                    {pedido._count.itens}
                  </span>
                  {pedido.resumo.valorTotalEstimado !== null && (
                    <p className="mt-0.5 font-mono text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                      {formatCurrencyBr(pedido.resumo.valorTotalEstimado)}
                    </p>
                  )}
                </td>
                <td className="px-4 py-3">
                  <PedidoProgressBar
                    status={pedido.status}
                    recebida={pedido.resumo.totalQuantidadeRecebida}
                    pedida={pedido.resumo.totalQuantidadePedida}
                    percentual={pedido.resumo.percentualRecebido}
                  />
                </td>
                <td className="whitespace-nowrap px-4 py-3">
                  <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    {pedido.criadoPor.nome}
                  </p>
                  <p className="text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                    {formatDateTimeBr(pedido.createdAt)}
                  </p>
                </td>
                <td className="whitespace-nowrap px-4 py-3">
                  <PedidoStatusBadge status={pedido.status} />
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-right">
                  <Link
                    to={`/pedidos/${pedido.id}`}
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                  >
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Ver Detalhes</span>
                  </Link>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
