import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

export type ThemeMode = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';
export type AccentTheme = 'azul' | 'indigo' | 'petroleo' | 'grafite' | 'ambar';

export interface AccentOption {
  id: AccentTheme;
  label: string;
  description: string;
  swatchLight: string;
  swatchDark: string;
}

export const ACCENT_OPTIONS: readonly AccentOption[] = [
  {
    id: 'azul',
    label: 'Azul SaaS',
    description: 'Azul limpo e equilibrado',
    swatchLight: '#2563eb',
    swatchDark: '#60a5fa',
  },
  {
    id: 'indigo',
    label: 'Índigo',
    description: 'Índigo meia-noite e ardósia',
    swatchLight: '#2e3a87',
    swatchDark: '#8fa2d8',
  },
  {
    id: 'petroleo',
    label: 'Petróleo',
    description: 'Ciano e verde-petróleo',
    swatchLight: '#007e83',
    swatchDark: '#2dd4bf',
  },
  {
    id: 'grafite',
    label: 'Grafite',
    description: 'Neutro minimalista',
    swatchLight: '#1e293b',
    swatchDark: '#e2e8f0',
  },
  {
    id: 'ambar',
    label: 'Âmbar Suave',
    description: 'Âmbar clássico contido',
    swatchLight: '#d97706',
    swatchDark: '#fbbf24',
  },
] as const;

const THEME_STORAGE_KEY = 'theme';
const ACCENT_STORAGE_KEY = 'accent';

interface ThemeContextValue {
  theme: ThemeMode;
  resolvedTheme: ResolvedTheme;
  systemTheme: ResolvedTheme;
  setTheme: (next: ThemeMode) => void;
  accent: AccentTheme;
  setAccent: (next: AccentTheme) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function isValidAccent(raw: string | null): raw is AccentTheme {
  return (
    raw === 'azul' ||
    raw === 'indigo' ||
    raw === 'petroleo' ||
    raw === 'grafite' ||
    raw === 'ambar'
  );
}

function readStoredTheme(): ThemeMode {
  try {
    const raw = localStorage.getItem(THEME_STORAGE_KEY);
    if (raw === 'light' || raw === 'dark' || raw === 'system') {
      return raw;
    }
  } catch {
    // Ignora indisponibilidade de storage
  }
  return 'system';
}

function readStoredAccent(): AccentTheme {
  try {
    const raw = localStorage.getItem(ACCENT_STORAGE_KEY);
    if (isValidAccent(raw)) {
      return raw;
    }
  } catch {
    // Ignora indisponibilidade de storage
  }
  return 'azul';
}

function getSystemTheme(): ResolvedTheme {
  if (typeof window === 'undefined' || !window.matchMedia) return 'light';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function applyThemeToDocument(mode: ThemeMode, resolved: ResolvedTheme): void {
  if (typeof document === 'undefined') return;
  document.documentElement.classList.toggle('dark', resolved === 'dark');
  const meta = document.querySelector('meta[name="color-scheme"]');
  if (meta) {
    meta.setAttribute('content', mode === 'system' ? 'light dark' : mode);
  }
}

function applyAccentToDocument(accent: AccentTheme): void {
  if (typeof document === 'undefined') return;
  document.documentElement.dataset.accent = accent;
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>(readStoredTheme);
  const [accent, setAccentState] = useState<AccentTheme>(readStoredAccent);
  const [systemTheme, setSystemTheme] = useState<ResolvedTheme>(getSystemTheme);

  const resolvedTheme: ResolvedTheme = theme === 'system' ? systemTheme : theme;

  useEffect(() => {
    applyThemeToDocument(theme, resolvedTheme);
  }, [theme, resolvedTheme]);

  useEffect(() => {
    applyAccentToDocument(accent);
  }, [accent]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const media = window.matchMedia('(prefers-color-scheme: dark)');

    const handleChange = () => {
      setSystemTheme(media.matches ? 'dark' : 'light');
    };

    handleChange();
    media.addEventListener('change', handleChange);
    return () => media.removeEventListener('change', handleChange);
  }, []);

  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key === THEME_STORAGE_KEY) {
        setThemeState(readStoredTheme());
      } else if (event.key === ACCENT_STORAGE_KEY) {
        setAccentState(readStoredAccent());
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const setTheme = useCallback((next: ThemeMode) => {
    setThemeState(next);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Ignora indisponibilidade de storage
    }
  }, []);

  const setAccent = useCallback((next: AccentTheme) => {
    setAccentState(next);
    try {
      localStorage.setItem(ACCENT_STORAGE_KEY, next);
    } catch {
      // Ignora indisponibilidade de storage
    }
  }, []);

  const value = useMemo(
    () => ({
      theme,
      resolvedTheme,
      systemTheme,
      setTheme,
      accent,
      setAccent,
    }),
    [theme, resolvedTheme, systemTheme, setTheme, accent, setAccent],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme deve ser usado dentro de ThemeProvider');
  }
  return ctx;
}
