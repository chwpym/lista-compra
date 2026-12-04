import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Layers, ShoppingCart } from 'lucide-react';
import type { NavItemConfig } from '@/config/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { useEmpresa } from '@/contexts/EmpresaContext';

interface PlaceholderPageProps {
  item: NavItemConfig;
}

export function PlaceholderPage({ item }: PlaceholderPageProps) {
  const { user } = useAuth();
  const { empresaAtiva } = useEmpresa();
  const [searchParams] = useSearchParams();
  const pedidoId = searchParams.get('pedidoId');
  const Icon = item.icon;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
            <Icon className="h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">{item.label}</h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                <Layers className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                Previsto para a {item.phase}
              </span>
            </div>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {item.summary}
            </p>
            {pedidoId && item.path === '/xml' && (
              <div className="mt-3 inline-flex flex-wrap items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-200">
                <ShoppingCart className="h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400" aria-hidden="true" />
                <span>
                  Pedido pré-selecionado para conferência futura. Quando a {item.phase} estiver ativa, a importação vinculará automaticamente este pedido.
                </span>
                <Link
                  to={`/pedidos/${pedidoId}`}
                  className="font-bold underline hover:text-amber-950 dark:hover:text-amber-100"
                >
                  Voltar ao pedido
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="mt-6 grid gap-3 border-t border-slate-100 pt-5 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-300 sm:grid-cols-2">
        <div className="flex items-center gap-2 rounded-lg bg-slate-50 px-3.5 py-2.5 dark:bg-slate-800/70">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
          <span>
            Sessão ativa: <strong className="text-slate-800 dark:text-slate-100">{user?.nome}</strong> ({user?.perfil})
          </span>
        </div>

        <div className="flex items-center gap-2 rounded-lg bg-slate-50 px-3.5 py-2.5 dark:bg-slate-800/70">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
          <span>
            Empresa ativa:{' '}
            <strong className="text-slate-800 dark:text-slate-100">
              {empresaAtiva
                ? `${empresaAtiva.codigoErp} — ${empresaAtiva.razaoSocial}`
                : 'Carregando...'}
            </strong>
          </span>
        </div>
      </div>
    </section>
  );
}
