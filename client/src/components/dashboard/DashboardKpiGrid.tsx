import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ClipboardList,
  FileCode2,
  PackageX,
  ShoppingCart,
  TrendingDown,
} from 'lucide-react';
import type { DashboardKpis } from '@/types/dashboard';

interface DashboardKpiGridProps {
  kpis: DashboardKpis | undefined;
  isLoading: boolean;
  onOpenReposicao: () => void;
}

const CARD_BASE =
  'group flex flex-col justify-between gap-3 rounded-xl border border-slate-200/90 bg-white p-4 text-left shadow-xs transition hover:-translate-y-0.5 hover:border-brand-400/70 hover:shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:hover:border-brand-500/50';

export function DashboardKpiGrid({ kpis, isLoading, onOpenReposicao }: DashboardKpiGridProps) {
  if (isLoading && !kpis) {
    return (
      <section aria-label="Indicadores operacionais" className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {Array.from({ length: 5 }).map((_, index) => (
          <div
            key={index}
            className="h-32 animate-pulse rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="h-4 w-28 rounded bg-slate-200 dark:bg-slate-800" />
            <div className="mt-4 h-8 w-16 rounded bg-slate-200 dark:bg-slate-800" />
            <div className="mt-3 h-3 w-32 rounded bg-slate-100 dark:bg-slate-800/70" />
          </div>
        ))}
      </section>
    );
  }

  const data: DashboardKpis = kpis ?? {
    itensAComprar: 0,
    itensUrgentes: 0,
    pedidosAbertos: 0,
    pedidosParciais: 0,
    produtosAbaixoMinimo: 0,
    produtosSemCodigoErp: 0,
    xmlsPendentes: 0,
  };

  const pedidosEmAndamento = data.pedidosAbertos + data.pedidosParciais;

  return (
    <section
      aria-label="Indicadores operacionais"
      className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5"
    >
      <Link to="/lista" className={CARD_BASE}>
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">
            Itens a Comprar
          </span>
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-100 text-amber-700 dark:bg-amber-950/70 dark:text-amber-400">
            <ClipboardList className="h-4 w-4" aria-hidden="true" />
          </span>
        </div>

        <div className="flex items-baseline gap-2.5">
          <span className="text-3xl font-bold tracking-tight text-slate-900 tabular-nums dark:text-slate-100">
            {data.itensAComprar}
          </span>
          {data.itensUrgentes > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2 py-0.5 text-[11px] font-bold text-red-700 tabular-nums dark:bg-red-950/70 dark:text-red-300">
              <AlertTriangle className="h-3 w-3" aria-hidden="true" />
              {data.itensUrgentes} {data.itensUrgentes === 1 ? 'urgente' : 'urgentes'}
            </span>
          )}
        </div>

        <p className="text-xs font-medium text-slate-500 group-hover:text-brand-700 dark:text-slate-400 dark:group-hover:text-brand-400">
          Abrir caderno digital →
        </p>
      </Link>

      <Link to="/pedidos" className={CARD_BASE}>
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">
            Pedidos em Andamento
          </span>
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-100 text-sky-700 dark:bg-sky-950/70 dark:text-sky-400">
            <ShoppingCart className="h-4 w-4" aria-hidden="true" />
          </span>
        </div>

        <span className="text-3xl font-bold tracking-tight text-slate-900 tabular-nums dark:text-slate-100">
          {pedidosEmAndamento}
        </span>

        <p className="text-xs font-medium text-slate-500 tabular-nums dark:text-slate-400">
          {data.pedidosAbertos} {data.pedidosAbertos === 1 ? 'aberto' : 'abertos'} ·{' '}
          {data.pedidosParciais} {data.pedidosParciais === 1 ? 'parcial' : 'parciais'}
        </p>
      </Link>

      <button type="button" onClick={onOpenReposicao} className={CARD_BASE}>
        <div className="flex w-full items-center justify-between gap-2">
          <span className="text-xs font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">
            Abaixo do Mínimo
          </span>
          <span
            className={`flex h-8 w-8 items-center justify-center rounded-lg ${
              data.produtosAbaixoMinimo > 0
                ? 'bg-amber-100 text-amber-700 dark:bg-amber-950/70 dark:text-amber-400'
                : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-400'
            }`}
          >
            <TrendingDown className="h-4 w-4" aria-hidden="true" />
          </span>
        </div>

        <span className="text-3xl font-bold tracking-tight text-slate-900 tabular-nums dark:text-slate-100">
          {data.produtosAbaixoMinimo}
        </span>

        <p className="text-xs font-medium text-slate-500 group-hover:text-brand-700 dark:text-slate-400 dark:group-hover:text-brand-400">
          Ver sugestões de reposição →
        </p>
      </button>

      <Link to="/produtos?semCodigoErp=true" className={CARD_BASE}>
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">
            Sem Código ERP
          </span>
          <span
            className={`flex h-8 w-8 items-center justify-center rounded-lg ${
              data.produtosSemCodigoErp > 0
                ? 'bg-orange-100 text-orange-700 dark:bg-orange-950/70 dark:text-orange-400'
                : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
            }`}
          >
            <PackageX className="h-4 w-4" aria-hidden="true" />
          </span>
        </div>

        <span className="text-3xl font-bold tracking-tight text-slate-900 tabular-nums dark:text-slate-100">
          {data.produtosSemCodigoErp}
        </span>

        <p className="text-xs font-medium text-slate-500 group-hover:text-brand-700 dark:text-slate-400 dark:group-hover:text-brand-400">
          Filtrar no catálogo →
        </p>
      </Link>

      <Link to="/xml" className={CARD_BASE}>
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">
            XMLs Pendentes
          </span>
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
            <FileCode2 className="h-4 w-4" aria-hidden="true" />
          </span>
        </div>

        <span className="text-3xl font-bold tracking-tight text-slate-900 tabular-nums dark:text-slate-100">
          {data.xmlsPendentes}
        </span>

        <p className="text-xs font-medium text-slate-500 group-hover:text-brand-700 dark:text-slate-400 dark:group-hover:text-brand-400">
          Aguardando conferência →
        </p>
      </Link>
    </section>
  );
}
