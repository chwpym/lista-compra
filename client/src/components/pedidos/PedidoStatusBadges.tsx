import { formatDecimalBr } from '@/lib/formatters';
import type { StatusPedido, StatusPedidoItem } from '@/types/pedidos';

export function PedidoStatusBadge({ status }: { status: StatusPedido }) {
  switch (status) {
    case 'ABERTO':
      return (
        <span className="inline-flex items-center rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-900 dark:bg-amber-950/70 dark:text-amber-300">
          Aberto
        </span>
      );
    case 'PARCIAL':
      return (
        <span className="inline-flex items-center rounded-full bg-sky-100 px-2.5 py-0.5 text-[11px] font-bold text-sky-900 dark:bg-sky-950/70 dark:text-sky-300">
          Parcial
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

export function PedidoItemStatusBadge({ status }: { status: StatusPedidoItem }) {
  switch (status) {
    case 'PENDENTE':
      return (
        <span className="inline-flex items-center rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-900 dark:bg-amber-950/70 dark:text-amber-300">
          Pendente
        </span>
      );
    case 'PARCIAL':
      return (
        <span className="inline-flex items-center rounded-full bg-sky-100 px-2.5 py-0.5 text-[11px] font-bold text-sky-900 dark:bg-sky-950/70 dark:text-sky-300">
          Parcial
        </span>
      );
    case 'RECEBIDO':
      return (
        <span className="inline-flex items-center rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-900 dark:bg-emerald-950/70 dark:text-emerald-300">
          Recebido
        </span>
      );
    case 'DEVOLVIDO_LISTA':
      return (
        <span className="inline-flex items-center rounded-full bg-violet-100 px-2.5 py-0.5 text-[11px] font-bold text-violet-900 dark:bg-violet-950/70 dark:text-violet-300">
          Devolvido à Lista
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

export function PedidoProgressBar({
  status,
  recebida,
  pedida,
  percentual,
}: {
  status: StatusPedido;
  recebida: number;
  pedida: number;
  percentual: number;
}) {
  const isCanceled = status === 'CANCELADO';
  return (
    <div className="min-w-[140px] space-y-1">
      <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600 tabular-nums dark:text-slate-400">
        <span>
          {formatDecimalBr(recebida, 2)} / {formatDecimalBr(pedida, 2)}
        </span>
        <span>{percentual}%</span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
        <div
          className={`h-full rounded-full transition-all ${
            isCanceled
              ? 'bg-slate-400 dark:bg-slate-600'
              : percentual >= 100
                ? 'bg-emerald-500'
                : percentual > 0
                  ? 'bg-brand-500'
                  : 'bg-slate-300 dark:bg-slate-700'
          }`}
          style={{ width: `${percentual}%` }}
        />
      </div>
    </div>
  );
}
