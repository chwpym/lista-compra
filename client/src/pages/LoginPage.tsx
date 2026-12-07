import { useId, useRef, useState, type FormEvent } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, Wrench } from 'lucide-react';
import { AccentPicker } from '@/components/AccentPicker';
import { ThemeToggle } from '@/components/ThemeToggle';
import { useAuth } from '@/contexts/AuthContext';
import { ApiError } from '@/lib/api';

interface LocationState {
  from?: {
    pathname: string;
    search?: string;
  };
}

export function LoginPage() {
  const { isAuthenticated, isLoading, login, isLoggingIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const headingId = useId();
  const errorId = useId();

  const emailRef = useRef<HTMLInputElement>(null);
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const state = location.state as LocationState | null;
  const redirectTo = state?.from?.pathname
    ? `${state.from.pathname}${state.from.search ?? ''}`
    : '/';

  if (!isLoading && isAuthenticated) {
    return <Navigate to={redirectTo} replace />;
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);

    try {
      await login({ email: email.trim(), senha });
      navigate(redirectTo, { replace: true });
    } catch (error) {
      if (error instanceof ApiError) {
        setErrorMessage(error.message);
      } else {
        setErrorMessage('Não foi possível conectar ao servidor. Tente novamente.');
      }
      emailRef.current?.focus();
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-slate-100 px-4 py-8 dark:bg-slate-950">
      <div className="absolute top-4 right-4 flex items-center gap-2">
        <AccentPicker variant="compact" />
        <ThemeToggle variant="compact" />
      </div>

      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900 dark:shadow-2xl sm:p-8">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-600 text-brand-fg shadow-sm">
            <Wrench className="h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            <h1 id={headingId} className="text-xl font-bold text-slate-900 dark:text-slate-100">
              Controle de Compras
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">Controle de Compras de Balcão</p>
          </div>
        </div>

        <form
          method="post"
          onSubmit={(event) => void handleSubmit(event)}
          aria-labelledby={headingId}
          className="space-y-5"
        >
          {errorMessage && (
            <div
              id={errorId}
              role="alert"
              aria-live="polite"
              className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-700 dark:border-red-900/70 dark:bg-red-950/60 dark:text-red-300"
            >
              {errorMessage}
            </div>
          )}

          <div>
            <label
              htmlFor="email"
              className="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-200"
            >
              E-mail <span aria-hidden="true" className="text-red-600 dark:text-red-400">*</span>
            </label>
            <input
              ref={emailRef}
              id="email"
              name="email"
              type="email"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                if (errorMessage) setErrorMessage(null);
              }}
              autoComplete="username"
              spellCheck={false}
              enterKeyHint="next"
              required
              aria-invalid={Boolean(errorMessage)}
              aria-describedby={errorMessage ? errorId : undefined}
              placeholder="balcao@sistema.local"
              className="min-h-12 w-full rounded-lg border border-slate-300 bg-white px-3.5 text-base text-slate-900 placeholder:text-slate-400 focus:border-brand-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
            />
          </div>

          <div>
            <label
              htmlFor="password"
              className="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-200"
            >
              Senha <span aria-hidden="true" className="text-red-600 dark:text-red-400">*</span>
            </label>
            <div className="relative">
              <input
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                value={senha}
                onChange={(event) => {
                  setSenha(event.target.value);
                  if (errorMessage) setErrorMessage(null);
                }}
                autoComplete="current-password"
                enterKeyHint="done"
                required
                aria-invalid={Boolean(errorMessage)}
                aria-describedby={errorMessage ? errorId : undefined}
                placeholder="Digite sua senha"
                className="min-h-12 w-full rounded-lg border border-slate-300 bg-white pr-12 pl-3.5 text-base text-slate-900 placeholder:text-slate-400 focus:border-brand-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-pressed={showPassword}
                aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-r-lg text-slate-500 transition hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
              >
                {showPassword ? (
                  <EyeOff className="h-5 w-5" aria-hidden="true" />
                ) : (
                  <Eye className="h-5 w-5" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoggingIn}
            className="flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-brand-600 px-4 text-base font-semibold text-brand-fg shadow-sm transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60 dark:hover:bg-brand-500"
          >
            <Lock className="h-4 w-4" aria-hidden="true" />
            <span>{isLoggingIn ? 'Entrando...' : 'Entrar'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
