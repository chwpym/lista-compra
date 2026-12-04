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
          ? 'w-full border-slate-700 bg-slate-800/80'
          : 'border-slate-200 bg-slate-100 dark:border-slate-700 dark:bg-slate-800'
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
                      ? 'bg-amber-500 text-slate-950 shadow-xs'
                      : 'text-slate-300 hover:bg-slate-700/70 hover:text-white'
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
