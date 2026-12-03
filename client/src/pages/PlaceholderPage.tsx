import { CheckCircle2, Layers } from 'lucide-react';
import type { NavItemConfig } from '@/config/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { useEmpresa } from '@/contexts/EmpresaContext';

interface PlaceholderPageProps {
  item: NavItemConfig;
}

export function PlaceholderPage({ item }: PlaceholderPageProps) {
  const { user } = useAuth();
  const { empresaAtiva } = useEmpresa();
  const Icon = item.icon;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
            <Icon className="h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-bold text-slate-900">{item.label}</h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                <Layers className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
                Previsto para a {item.phase}
              </span>
            </div>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">
              {item.summary}
            </p>
          </div>
        </div>
      </div>

      <div className="mt-6 grid gap-3 border-t border-slate-100 pt-5 text-xs text-slate-600 sm:grid-cols-2">
        <div className="flex items-center gap-2 rounded-lg bg-slate-50 px-3.5 py-2.5">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
          <span>
            Sessão ativa: <strong className="text-slate-800">{user?.nome}</strong> ({user?.perfil})
          </span>
        </div>

        <div className="flex items-center gap-2 rounded-lg bg-slate-50 px-3.5 py-2.5">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
          <span>
            Empresa ativa:{' '}
            <strong className="text-slate-800">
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
