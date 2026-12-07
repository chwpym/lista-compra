import { useEffect, useId, useRef, useState } from 'react';
import { Check, Palette } from 'lucide-react';
import { ACCENT_OPTIONS, useTheme, type AccentTheme } from '@/contexts/ThemeContext';

interface AccentPickerProps {
  variant?: 'compact' | 'cards';
  placement?: 'down' | 'up';
}

export function AccentPicker({ variant = 'compact', placement = 'down' }: AccentPickerProps) {
  const { accent, setAccent, resolvedTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const currentOption = ACCENT_OPTIONS.find((opt) => opt.id === accent) ?? ACCENT_OPTIONS[0];
  const getSwatch = (opt: (typeof ACCENT_OPTIONS)[number]) =>
    resolvedTheme === 'dark' ? opt.swatchDark : opt.swatchLight;

  const handleSelect = (next: AccentTheme) => {
    setAccent(next);
    setOpen(false);
  };

  if (variant === 'cards') {
    return (
      <div role="radiogroup" aria-label="Cor do tema" className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {ACCENT_OPTIONS.map((option) => {
          const active = accent === option.id;
          return (
            <button
              key={option.id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => setAccent(option.id)}
              className={`group flex flex-col items-start gap-2 rounded-xl border p-3 text-left transition ${
                active
                  ? 'border-brand-500 bg-brand-50/70 ring-1 ring-brand-500/30 dark:border-brand-400 dark:bg-brand-500/15 dark:ring-brand-400/30'
                  : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700 dark:hover:bg-slate-800/70'
              }`}
            >
              <div className="flex w-full items-center justify-between gap-2">
                <span
                  className="h-5 w-5 rounded-full ring-2 ring-white shadow-xs dark:ring-slate-900"
                  style={{ backgroundColor: getSwatch(option) }}
                  aria-hidden="true"
                />
                {active && (
                  <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-brand-600 text-brand-fg">
                    <Check className="h-3 w-3" aria-hidden="true" />
                  </span>
                )}
              </div>
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                  {option.label}
                </p>
                <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                  {option.description}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={`Cor do tema: ${currentOption.label}`}
        title={`Cor do tema: ${currentOption.label}`}
        className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200/90 bg-slate-200/60 px-2 text-xs font-semibold text-slate-700 transition hover:bg-white hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-100"
      >
        <Palette className="h-3.5 w-3.5 shrink-0 text-brand-600 dark:text-brand-400" aria-hidden="true" />
        <span
          className="h-2.5 w-2.5 shrink-0 rounded-full ring-1 ring-slate-900/15 dark:ring-white/25"
          style={{ backgroundColor: getSwatch(currentOption) }}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          id={menuId}
          role="menu"
          aria-label="Selecionar cor do tema"
          className={`absolute z-40 w-44 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg dark:border-slate-800 dark:bg-slate-900 ${
            placement === 'up' ? 'bottom-full left-0 mb-1.5' : 'top-full right-0 mt-1.5'
          }`}
        >
          <p className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            Cor do tema
          </p>
          {ACCENT_OPTIONS.map((option) => {
            const active = accent === option.id;
            return (
              <button
                key={option.id}
                type="button"
                role="menuitemradio"
                aria-checked={active}
                onClick={() => handleSelect(option.id)}
                className={`flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left text-xs font-medium transition ${
                  active
                    ? 'bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300'
                    : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                <span className="flex items-center gap-2">
                  <span
                    className="h-3 w-3 shrink-0 rounded-full ring-1 ring-slate-900/15 dark:ring-white/25"
                    style={{ backgroundColor: getSwatch(option) }}
                    aria-hidden="true"
                  />
                  <span>{option.label}</span>
                </span>
                {active && (
                  <Check className="h-3.5 w-3.5 shrink-0 text-brand-600 dark:text-brand-400" aria-hidden="true" />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
