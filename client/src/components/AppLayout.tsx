import { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Building2, Download, LogOut, Menu, Wrench } from 'lucide-react';
import { AccentPicker } from '@/components/AccentPicker';
import { MobileDrawer } from '@/components/MobileDrawer';
import { ThemeToggle } from '@/components/ThemeToggle';
import { NAV_ITEMS } from '@/config/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { useEmpresa } from '@/contexts/EmpresaContext';
import { usePwaInstall } from '@/hooks/usePwaInstall';

const DRAWER_ID = 'mobile-nav-drawer';

export function AppLayout() {
  const { user, logout, isLoggingOut } = useAuth();
  const { empresas, empresaAtiva, setEmpresaAtivaId, showSelector } = useEmpresa();
  const { canInstall, promptInstall } = usePwaInstall();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  if (!user) return null;

  const currentNav = NAV_ITEMS.find((item) =>
    item.path === '/'
      ? location.pathname === '/'
      : location.pathname === item.path || location.pathname.startsWith(`${item.path}/`),
  );
  const pageTitle = currentNav?.label ?? 'Compras';

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="flex min-h-dvh bg-slate-100 text-slate-900 dark:bg-slate-950 dark:text-slate-100 lg:h-dvh lg:overflow-hidden print:block print:h-auto print:min-h-0 print:overflow-visible print:bg-white print:text-slate-900">
      {/* Sidebar fixa no desktop integrada ao shell unificado */}
      <aside
        className="hidden lg:flex lg:h-full lg:w-64 lg:shrink-0 lg:flex-col lg:overflow-hidden print:hidden"
        aria-label="Menu lateral"
      >
        <div className="flex h-14 shrink-0 items-center gap-3 px-4">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-600 text-brand-fg shadow-xs">
            <Wrench className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold tracking-tight text-slate-900 dark:text-slate-100">
              Controle de Compras
            </p>
            <p className="truncate text-xs text-slate-500 dark:text-slate-400">Auto Peças</p>
          </div>
        </div>

        <nav className="min-h-0 flex-1 space-y-0.5 overflow-y-auto px-3 py-2" aria-label="Navegação principal">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === '/'}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
                    isActive
                      ? 'bg-white text-brand-700 shadow-xs ring-1 ring-slate-200/90 dark:bg-brand-500/15 dark:text-brand-300 dark:ring-1 dark:ring-brand-500/25'
                      : 'text-slate-600 hover:bg-slate-200/75 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-900 dark:hover:text-slate-100'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      className={`h-5 w-5 shrink-0 ${isActive ? 'text-brand-600 dark:text-brand-400' : ''}`}
                      aria-hidden="true"
                    />
                    <span>{item.label}</span>
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="mt-auto shrink-0 px-3 pb-3 pt-2">
          <div className="border-t border-slate-200/70 pt-3 dark:border-slate-800/70">
            <div className="mb-2 flex items-center justify-between gap-2 px-1">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {user.nome}
                </p>
                <p className="truncate text-xs text-slate-500 dark:text-slate-400">{user.email}</p>
              </div>
              <span className="shrink-0 rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-semibold text-brand-700 dark:bg-brand-500/15 dark:text-brand-300">
                {user.perfil}
              </span>
            </div>

            <button
              type="button"
              onClick={() => void handleLogout()}
              disabled={isLoggingOut}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-200/75 hover:text-slate-900 disabled:opacity-50 dark:text-slate-400 dark:hover:bg-slate-900 dark:hover:text-slate-100"
            >
              <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{isLoggingOut ? 'Saindo...' : 'Sair'}</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Drawer acessível para mobile */}
      <MobileDrawer
        id={DRAWER_ID}
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        user={user}
        empresaAtiva={empresaAtiva}
        onLogout={() => void handleLogout()}
        isLoggingOut={isLoggingOut}
        canInstall={canInstall}
        onInstall={() => void promptInstall()}
      />

      {/* Área principal */}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col lg:h-full lg:overflow-hidden print:h-auto print:overflow-visible">
        <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between gap-3 bg-slate-100/95 px-4 backdrop-blur-xs dark:bg-slate-950/95 lg:px-6 print:hidden">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Abrir menu de navegação"
              aria-expanded={drawerOpen}
              aria-controls={DRAWER_ID}
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 lg:hidden"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>

            <h1 className="truncate text-base font-semibold text-slate-900 dark:text-slate-100 sm:text-lg">
              {pageTitle}
            </h1>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">
            {canInstall && (
              <button
                type="button"
                onClick={() => void promptInstall()}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200/90 bg-white/80 px-2.5 text-xs font-semibold text-slate-700 transition hover:bg-white hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900/80 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <Download className="h-3.5 w-3.5 shrink-0 text-brand-600 dark:text-brand-400" aria-hidden="true" />
                <span>Instalar App</span>
              </button>
            )}

            <AccentPicker variant="compact" />
            <ThemeToggle variant="compact" />

            {/* Regra multi-empresa silenciosa: só exibe seletor quando há 2+ empresas ativas */}
            {showSelector && empresaAtiva && (
              <div className="flex items-center gap-2">
                <label htmlFor="empresa-select" className="sr-only">
                  Empresa ativa
                </label>
                <Building2 className="hidden h-4 w-4 text-slate-500 dark:text-slate-400 sm:block" aria-hidden="true" />
                <select
                  id="empresa-select"
                  name="empresaId"
                  value={empresaAtiva.id}
                  onChange={(event) => setEmpresaAtivaId(event.target.value)}
                  className="h-9 max-w-[200px] rounded-lg border border-slate-300 bg-white px-2.5 text-sm font-medium text-slate-800 shadow-xs dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 sm:max-w-xs"
                >
                  {empresas.map((empresa) => (
                    <option key={empresa.id} value={empresa.id}>
                      {empresa.codigoErp} — {empresa.razaoSocial}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </header>

        <main className="flex-1 bg-slate-50 p-4 sm:p-6 lg:min-h-0 lg:overflow-y-auto lg:rounded-tl-2xl lg:border-t lg:border-l lg:border-slate-200/80 dark:bg-slate-900/70 dark:lg:border-slate-800/80 print:overflow-visible print:rounded-none print:border-0 print:bg-white print:p-0">
          <div className="mx-auto w-full max-w-6xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
