import { Monitor, Moon, Sun } from 'lucide-react';
import { useTheme, type ThemeMode } from '@/contexts/ThemeContext';

interface ThemeToggleProps {
  variant?: 'compact' | 'full';
}

const OPTIONS: Array<{
  mode: ThemeMode;
  label: string;
  Icon: typeof Sun;
}> = [
  { mode: 'light', label: 'Claro', Icon: Sun },
  { mode: 'system', label: 'Sistema', Icon: Monitor },
  { mode: 'dark', label: 'Escuro', Icon: Moon },
];

export function ThemeToggle({ variant = 'compact' }: ThemeToggleProps) {
  const { theme, systemTheme, setTheme } = useTheme();

  return (
    <div
      role="group"
      aria-label="Tema da interface"
      className={`inline-flex items-center rounded-lg border p-0.5 ${
        variant === 'full'
          ? 'w-full border-slate-200 bg-slate-200/70 dark:border-slate-800 dark:bg-slate-900'
          : 'border-slate-200/90 bg-slate-200/60 dark:border-slate-800 dark:bg-slate-900'
      }`}
    >
      {OPTIONS.map(({ mode, label, Icon }) => {
        const active = theme === mode;
        const title =
          mode === 'system'
            ? `Sistema (atual: ${systemTheme === 'dark' ? 'escuro' : 'claro'})`
            : `Tema ${label}`;

        return (
          <button
            key={mode}
            type="button"
            onClick={() => setTheme(mode)}
            aria-pressed={active}
            aria-label={title}
            title={title}
            className={`inline-flex items-center justify-center gap-1.5 rounded-md font-semibold transition ${
              variant === 'full'
                ? `min-h-9 flex-1 px-2 text-xs ${
                    active
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-amber-500 dark:text-slate-950'
                      : 'text-slate-600 hover:bg-white/60 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100'
                  }`
                : `h-7 px-2 text-xs ${
                    active
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-amber-300'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                  }`
            }`}
          >
            <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {variant === 'full' && <span>{label}</span>}
          </button>
        );
      })}
    </div>
  );
}
