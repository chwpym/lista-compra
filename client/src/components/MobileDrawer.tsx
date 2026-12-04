import { useCallback, useEffect, useRef } from 'react';
import { NavLink } from 'react-router-dom';
import { LogOut, Wrench, X } from 'lucide-react';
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
}

export function MobileDrawer({
  id,
  isOpen,
  onClose,
  user,
  empresaAtiva,
  onLogout,
  isLoggingOut,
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
          className="Drawer-sheet bg-slate-900 text-slate-100 shadow-2xl"
          aria-label="Menu principal móvel"
        >
          <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3.5">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-500 text-slate-950">
                <Wrench className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-white">Controle de Compras</p>
                <p className="truncate text-xs text-slate-400">
                  {empresaAtiva ? empresaAtiva.razaoSocial : 'Compras'}
                </p>
              </div>
            </div>

            <button
              type="button"
              autoFocus
              onClick={closeDrawer}
              aria-label="Fechar menu"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-300 transition hover:bg-slate-800 hover:text-white"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          <ul className="space-y-1 p-3">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.path}>
                  <NavLink
                    to={item.path}
                    onClick={closeDrawer}
                    className={({ isActive }) =>
                      `flex min-h-11 items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                        isActive
                          ? 'bg-amber-500 text-slate-950 shadow-sm'
                          : 'text-slate-200 hover:bg-slate-800 hover:text-white'
                      }`
                    }
                  >
                    <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </NavLink>
                </li>
              );
            })}
          </ul>

          <div className="space-y-3 border-t border-slate-800 p-4">
            <ThemeToggle variant="full" />

            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-white">{user.nome}</p>
                <p className="truncate text-xs text-slate-400">{user.email}</p>
              </div>
              <span className="shrink-0 rounded-full bg-slate-800 px-2.5 py-0.5 text-xs font-semibold text-amber-400">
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
              className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-slate-700 bg-slate-800/70 px-3 py-2 text-sm font-medium text-slate-100 transition hover:bg-slate-800 disabled:opacity-50"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>{isLoggingOut ? 'Saindo...' : 'Sair'}</span>
            </button>
          </div>
        </nav>
      </div>
    </dialog>
  );
}
