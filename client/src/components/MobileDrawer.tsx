import { useCallback, useEffect, useRef } from 'react';
import { NavLink } from 'react-router-dom';
import { Download, LogOut, Wrench, X } from 'lucide-react';
import { AccentPicker } from '@/components/AccentPicker';
import { ThemeToggle } from '@/components/ThemeToggle';
import { NAV_ITEMS } from '@/config/navigation';
import type { Empresa, User } from '@/types/auth';

interface MobileDrawerProps {
  id: string;
  isOpen: boolean;
  onClose: () => void;
  user: User;
  empresaAtiva: Empresa | null;
  onLogout: () => void;
  isLoggingOut: boolean;
  canInstall: boolean;
  onInstall: () => void;
}

export function MobileDrawer({
  id,
  isOpen,
  onClose,
  user,
  empresaAtiva,
  onLogout,
  isLoggingOut,
  canInstall,
  onInstall,
}: MobileDrawerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLElement>(null);
  const isClosingRef = useRef(false);

  const closeDrawer = useCallback(() => {
    const dialog = dialogRef.current;
    const scroller = scrollerRef.current;
    if (!dialog || !scroller || !dialog.open) {
      onClose();
      return;
    }
    isClosingRef.current = true;
    scroller.scrollTo({ left: scroller.offsetWidth, behavior: 'auto' });
  }, [onClose]);

  useEffect(() => {
    const dialog = dialogRef.current;
    const scroller = scrollerRef.current;
    const sheet = sheetRef.current;
    if (!dialog || !scroller || !sheet) return;

    const visibleThreshold = Math.min(0.05, 1 / Math.max(window.innerWidth, 1));

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries.at(-1);
        if (!entry) return;
        if (entry.intersectionRatio < visibleThreshold && dialog.open) {
          isClosingRef.current = false;
          dialog.close();
          onClose();
        }
      },
      { root: dialog, threshold: [visibleThreshold, 1] },
    );

    observer.observe(sheet);

    const supportsScrollTimeline =
      typeof CSS !== 'undefined' && CSS.supports('animation-timeline: scroll()');

    const handleScroll = () => {
      if (!sheet.offsetWidth) return;
      const ratio = Math.max(0, Math.min(1, 1 - scroller.scrollLeft / sheet.offsetWidth));
      dialog.style.setProperty('--drawer-backdrop', String(ratio));
    };

    if (!supportsScrollTimeline) {
      scroller.addEventListener('scroll', handleScroll, { passive: true });
    }

    return () => {
      observer.disconnect();
      if (!supportsScrollTimeline) {
        scroller.removeEventListener('scroll', handleScroll);
      }
    };
  }, [onClose]);

  useEffect(() => {
    const dialog = dialogRef.current;
    const scroller = scrollerRef.current;
    if (!dialog || !scroller) return;

    let cancelled = false;

    const openDrawer = async () => {
      if (dialog.open) return;
      isClosingRef.current = false;
      dialog.showModal();

      const supportsInitialTarget =
        typeof CSS !== 'undefined' && CSS.supports('scroll-initial-target', 'nearest');

      if (!supportsInitialTarget) {
        scroller.scrollTo({ left: scroller.offsetWidth, behavior: 'instant' });
        await new Promise<void>((resolve) => {
          requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
        });
      }

      if (!cancelled && dialog.open && !isClosingRef.current) {
        scroller.scrollTo({ left: 0, behavior: 'auto' });
      }
    };

    if (isOpen) {
      void openDrawer();
    } else if (dialog.open && !isClosingRef.current) {
      closeDrawer();
    }

    return () => {
      cancelled = true;
    };
  }, [isOpen, closeDrawer]);

  return (
    <dialog
      ref={dialogRef}
      id={id}
      className="Drawer lg:hidden"
      aria-label="Menu de navegação"
      onClick={(event) => {
        const sheet = sheetRef.current;
        if (sheet && !sheet.contains(event.target as Node)) {
          closeDrawer();
        }
      }}
      onCancel={(event) => {
        if (event.cancelable) {
          event.preventDefault();
          closeDrawer();
        } else {
          onClose();
        }
      }}
    >
      <div ref={scrollerRef} className="Drawer-scroller">
        <nav
          ref={sheetRef}
          className="Drawer-sheet bg-slate-100 text-slate-900 shadow-2xl dark:bg-slate-950 dark:text-slate-100"
          aria-label="Menu principal móvel"
        >
          <div className="flex items-center justify-between px-4 py-3.5">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-600 text-brand-fg shadow-xs">
                <Wrench className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-slate-900 dark:text-slate-100">
                  Controle de Compras
                </p>
                <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                  {empresaAtiva ? empresaAtiva.razaoSocial : 'Compras'}
                </p>
              </div>
            </div>

            <button
              type="button"
              autoFocus
              onClick={closeDrawer}
              aria-label="Fechar menu"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-200/80 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          <ul className="space-y-1 px-3 py-2">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.path}>
                  <NavLink
                    to={item.path}
                    end={item.path === '/'}
                    onClick={closeDrawer}
                    className={({ isActive }) =>
                      `flex min-h-11 items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                        isActive
                          ? 'bg-white text-brand-700 shadow-xs ring-1 ring-slate-200/90 dark:bg-brand-500/15 dark:text-brand-300 dark:ring-1 dark:ring-brand-500/25'
                          : 'text-slate-700 hover:bg-slate-200/75 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-900 dark:hover:text-white'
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
                </li>
              );
            })}
          </ul>

          <div className="space-y-3 px-3 pb-3 pt-2">
            {canInstall && (
              <button
                type="button"
                onClick={() => {
                  closeDrawer();
                  onInstall();
                }}
                className="flex min-h-10 w-full items-center justify-center gap-2 rounded-lg border border-slate-200/90 bg-white/75 px-3 py-2 text-sm font-semibold text-slate-800 transition hover:bg-white dark:border-slate-800 dark:bg-slate-900/80 dark:text-slate-100 dark:hover:bg-slate-800"
              >
                <Download className="h-4 w-4 shrink-0 text-brand-600 dark:text-brand-400" aria-hidden="true" />
                <span>Instalar App</span>
              </button>
            )}

            <div className="flex items-center gap-2">
              <AccentPicker variant="compact" placement="up" />
              <div className="min-w-0 flex-1">
                <ThemeToggle variant="full" />
              </div>
            </div>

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
                onClick={() => {
                  closeDrawer();
                  onLogout();
                }}
                disabled={isLoggingOut}
                className="flex min-h-11 w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-200/75 hover:text-slate-900 disabled:opacity-50 dark:text-slate-400 dark:hover:bg-slate-900 dark:hover:text-slate-100"
              >
                <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{isLoggingOut ? 'Saindo...' : 'Sair'}</span>
              </button>
            </div>
          </div>
        </nav>
      </div>
    </dialog>
  );
}
