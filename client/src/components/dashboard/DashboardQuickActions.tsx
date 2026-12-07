import { Link } from 'react-router-dom';
import { Building2, ClipboardList, FileCode2, PackagePlus, Search } from 'lucide-react';

interface DashboardQuickActionsProps {
  userName: string;
  empresaNome: string | null;
  empresaId: string;
  onOpenBuscarCatalogo: () => void;
  onOpenNovoProduto: () => void;
  onOpenNovoFornecedor: () => void;
}

function getSaudacao(hour: number): string {
  if (hour < 12) return 'Bom dia';
  if (hour < 18) return 'Boa tarde';
  return 'Boa noite';
}

function formatTodayLabel(): string {
  const formatted = new Intl.DateTimeFormat('pt-BR', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(new Date());
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

export function DashboardQuickActions({
  userName,
  empresaNome,
  empresaId,
  onOpenBuscarCatalogo,
  onOpenNovoProduto,
  onOpenNovoFornecedor,
}: DashboardQuickActionsProps) {
  const firstName = userName.trim().split(/\s+/)[0] || userName;
  const saudacao = getSaudacao(new Date().getHours());
  const todayLabel = formatTodayLabel();

  return (
    <section
      aria-label="Cabeçalho e ações rápidas"
      className="flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-5 lg:flex-row lg:items-center lg:justify-between"
    >
      <div className="min-w-0 space-y-1">
        <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500 tabular-nums dark:text-slate-400">
          <span>{todayLabel}</span>
          {empresaNome && (
            <>
              <span aria-hidden="true">·</span>
              <span className="truncate font-semibold text-slate-700 dark:text-slate-300">
                {empresaNome}
              </span>
            </>
          )}
        </div>
        <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-2xl">
          {saudacao}, {firstName}
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Resumo operacional de faltas no balcão, pedidos em aberto e pendências do catálogo.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={!empresaId}
          onClick={onOpenBuscarCatalogo}
          className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-brand-600 px-3.5 text-sm font-semibold text-brand-fg shadow-xs transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-50 dark:hover:bg-brand-500"
        >
          <Search className="h-4 w-4" aria-hidden="true" />
          <span>+ Buscar no Catálogo</span>
        </button>

        <button
          type="button"
          onClick={onOpenNovoProduto}
          className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 text-sm font-semibold text-slate-800 shadow-xs transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
        >
          <PackagePlus className="h-4 w-4 text-brand-600 dark:text-brand-400" aria-hidden="true" />
          <span>+ Novo Produto</span>
        </button>

        <button
          type="button"
          onClick={onOpenNovoFornecedor}
          className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 text-sm font-semibold text-slate-800 shadow-xs transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
        >
          <Building2 className="h-4 w-4 text-slate-600 dark:text-slate-300" aria-hidden="true" />
          <span>+ Novo Fornecedor</span>
        </button>

        <Link
          to="/lista"
          className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-800/70 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <ClipboardList className="h-4 w-4 text-brand-600 dark:text-brand-400" aria-hidden="true" />
          <span>Lista a Comprar</span>
        </Link>

        <Link
          to="/xml"
          className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-800/70 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <FileCode2 className="h-4 w-4 text-slate-600 dark:text-slate-300" aria-hidden="true" />
          <span>Importar XML</span>
        </Link>
      </div>
    </section>
  );
}
