import { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Building2, LogOut, Menu, Wrench } from 'lucide-react';
import { MobileDrawer } from '@/components/MobileDrawer';
import { ThemeToggle } from '@/components/ThemeToggle';
import { NAV_ITEMS } from '@/config/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { useEmpresa } from '@/contexts/EmpresaContext';

const DRAWER_ID = 'mobile-nav-drawer';

export function AppLayout() {
  const { user, logout, isLoggingOut } = useAuth();
  const { empresas, empresaAtiva, setEmpresaAtivaId, showSelector } = useEmpresa();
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
    <div className="flex min-h-screen bg-slate-100 text-slate-900 dark:bg-slate-950 dark:text-slate-100 print:bg-white print:text-slate-900">
      {/* Sidebar fixa no desktop integrada ao shell unificado */}
      <aside
        className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col print:hidden"
        aria-label="Menu lateral"
      >
        <div className="flex h-14 items-center gap-3 px-4">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-500 text-slate-950 shadow-xs">
            <Wrench className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold tracking-tight text-slate-900 dark:text-slate-100">
              Controle de Compras
            </p>
            <p className="truncate text-xs text-slate-500 dark:text-slate-400">Auto Peças</p>
          </div>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-2" aria-label="Navegação principal">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === '/'}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                    isActive
                      ? 'bg-amber-500 text-slate-950 shadow-xs'
                      : 'text-slate-600 hover:bg-slate-200/75 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-900 dark:hover:text-slate-100'
                  }`
                }
              >
                <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="p-3">
          <div className="rounded-xl bg-white/75 p-3 ring-1 ring-slate-200/70 dark:bg-slate-900/70 dark:ring-slate-800/80">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {user.nome}
                </p>
                <p className="truncate text-xs text-slate-500 dark:text-slate-400">{user.email}</p>
              </div>
              <span className="shrink-0 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800 dark:bg-slate-800 dark:text-amber-400">
                {user.perfil}
              </span>
            </div>

            <button
              type="button"
              onClick={() => void handleLogout()}
              disabled={isLoggingOut}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 dark:hover:bg-slate-800"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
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
      />

      {/* Área principal */}
      <div className="flex min-w-0 flex-1 flex-col">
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

            <div className="hidden items-center gap-3 sm:flex">
              <div className="text-right">
                <p className="text-xs font-semibold text-slate-800 dark:text-slate-100">{user.nome}</p>
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">{user.perfil}</p>
              </div>
              <button
                type="button"
                onClick={() => void handleLogout()}
                disabled={isLoggingOut}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Sair</span>
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 bg-slate-50 p-4 sm:p-6 lg:rounded-tl-2xl lg:border-t lg:border-l lg:border-slate-200/80 dark:bg-slate-900/70 dark:lg:border-slate-800/80 print:rounded-none print:border-0 print:bg-white print:p-0">
          <div className="mx-auto w-full max-w-6xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
