import { Link } from 'react-router-dom';
import { Flame, RotateCcw, ShoppingCart } from 'lucide-react';
import type { ListaCompraItem, StatusListaCompra } from '@/types/lista-compra';

export function ListaStatusBadge({ status }: { status: StatusListaCompra }) {
  switch (status) {
    case 'A_COMPRAR':
      return (
        <span className="inline-flex items-center rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-900 dark:bg-amber-950/70 dark:text-amber-300">
          A Comprar
        </span>
      );
    case 'EM_PEDIDO':
      return (
        <span className="inline-flex items-center rounded-full bg-sky-100 px-2.5 py-0.5 text-[11px] font-bold text-sky-900 dark:bg-sky-950/70 dark:text-sky-300">
          Em Pedido
        </span>
      );
    case 'CONCLUIDO':
      return (
        <span className="inline-flex items-center rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-900 dark:bg-emerald-950/70 dark:text-emerald-300">
          Concluído
        </span>
      );
    case 'CANCELADO':
      return (
        <span className="inline-flex items-center rounded-full bg-slate-200 px-2.5 py-0.5 text-[11px] font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
          Cancelado
        </span>
      );
  }
}

export function ListaItemIdentity({ item }: { item: ListaCompraItem }) {
  const prod = item.produto;
  const descricao = prod
    ? prod.descricao
    : item.descricaoLivre || item.codigoLivre || 'Item sem descrição';
  const codigoPrincipal = prod
    ? prod.codigoErp || prod.codigoFabricante
    : item.codigoLivre;
  const marca = prod ? prod.marca : item.marcaLivre;
  const aplicacao = prod ? prod.aplicacao : item.aplicacaoLivre;

  return (
    <div className="space-y-1">
      <div className="flex flex-wrap items-center gap-1.5">
        {item.urgente && (
          <span className="inline-flex items-center gap-1 rounded bg-red-600 px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-white dark:bg-red-700">
            <Flame className="h-3 w-3" aria-hidden="true" />
            URGENTE
          </span>
        )}
        {item.produtoId === null && (
          <span className="inline-flex items-center rounded border border-orange-300 bg-orange-100 px-1.5 py-0.5 text-[10px] font-bold text-orange-900 dark:border-orange-800 dark:bg-orange-950/70 dark:text-orange-300">
            Sem cadastro
          </span>
        )}
        {item.origemPedidoItemId && (
          <span className="inline-flex items-center gap-1 rounded border border-violet-300 bg-violet-100 px-1.5 py-0.5 text-[10px] font-bold text-violet-900 tabular-nums dark:border-violet-800 dark:bg-violet-950/70 dark:text-violet-300">
            <RotateCcw className="h-2.5 w-2.5" aria-hidden="true" />
            Retorno parcial
            {item.origemPedidoItem?.pedido?.numero
              ? ` #${item.origemPedidoItem.pedido.numero}`
              : ''}
          </span>
        )}
        {codigoPrincipal && (
          <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs font-bold text-slate-800 tabular-nums dark:bg-slate-800 dark:text-slate-200">
            {codigoPrincipal}
          </span>
        )}
        {marca && (
          <span className="rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[11px] font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
            {marca}
          </span>
        )}
        <span className="font-semibold text-slate-900 dark:text-slate-100">
          {descricao}
        </span>
      </div>

      {(aplicacao || item.observacao) && (
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {aplicacao && <span>{aplicacao}</span>}
          {aplicacao && item.observacao && <span> • </span>}
          {item.observacao && (
            <span className="font-medium text-slate-700 dark:text-slate-300">
              Obs.: {item.observacao}
            </span>
          )}
        </p>
      )}

      {item.status === 'EM_PEDIDO' && item.pedidoItem?.pedido && (
        <div className="pt-0.5">
          <Link
            to={`/pedidos/${item.pedidoItem.pedido.id}`}
            className="inline-flex items-center gap-1.5 rounded-full border border-sky-200 bg-sky-50 px-2.5 py-0.5 text-xs font-semibold text-sky-900 tabular-nums transition hover:border-sky-300 hover:bg-sky-100 dark:border-sky-800/80 dark:bg-sky-950/50 dark:text-sky-200 dark:hover:bg-sky-950/80"
          >
            <ShoppingCart className="h-3 w-3 text-sky-700 dark:text-sky-400" aria-hidden="true" />
            <span>
              Pedido #{item.pedidoItem.pedido.numero} •{' '}
              {item.pedidoItem.pedido.fornecedor.nomeFantasia ||
                item.pedidoItem.pedido.fornecedor.razaoSocial}
            </span>
          </Link>
        </div>
      )}
    </div>
  );
}
