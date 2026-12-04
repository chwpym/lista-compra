import { Link } from 'react-router-dom';
import { Eye } from 'lucide-react';
import {
  PedidoProgressBar,
  PedidoStatusBadge,
} from '@/components/pedidos/PedidoStatusBadges';
import { formatCurrencyBr, formatDateTimeBr } from '@/lib/formatters';
import type { PedidoListItem } from '@/types/pedidos';

export function PedidosCards({ items }: { items: PedidoListItem[] }) {
  return (
    <ul className="divide-y divide-slate-200 dark:divide-slate-800 md:hidden">
      {items.map((pedido) => {
        const fornecedorLabel =
          pedido.fornecedor.nomeFantasia || pedido.fornecedor.razaoSocial;
        return (
          <li key={pedido.id} className="space-y-3 p-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="inline-flex items-center rounded bg-slate-900 px-2 py-0.5 font-mono text-xs font-bold text-white tabular-nums dark:bg-slate-700">
                  Pedido #{pedido.numero}
                </span>
                <p className="mt-1 font-semibold text-slate-900 dark:text-slate-100">
                  {fornecedorLabel}
                </p>
              </div>
              <PedidoStatusBadge status={pedido.status} />
            </div>

            <PedidoProgressBar
              status={pedido.status}
              recebida={pedido.resumo.totalQuantidadeRecebida}
              pedida={pedido.resumo.totalQuantidadePedida}
              percentual={pedido.resumo.percentualRecebido}
            />

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 tabular-nums dark:text-slate-400">
              <span>
                <strong className="text-slate-900 dark:text-slate-100">
                  {pedido._count.itens}
                </strong>{' '}
                {pedido._count.itens === 1 ? 'item' : 'itens'}
                {pedido.resumo.valorTotalEstimado !== null && (
                  <> • {formatCurrencyBr(pedido.resumo.valorTotalEstimado)}</>
                )}
              </span>
              <span>
                {pedido.criadoPor.nome} • {formatDateTimeBr(pedido.createdAt)}
              </span>
            </div>

            <Link
              to={`/pedidos/${pedido.id}`}
              className="inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Ver Detalhes</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
