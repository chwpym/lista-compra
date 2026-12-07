import { useState, type FormEvent } from 'react';
import { useMutation } from '@tanstack/react-query';
import { CheckCircle2, KeyRound, Palette, ShieldCheck, UserCircle2 } from 'lucide-react';
import { AccentPicker } from '@/components/AccentPicker';
import { ThemeToggle } from '@/components/ThemeToggle';
import { useAuth } from '@/contexts/AuthContext';
import { ApiError, apiFetch } from '@/lib/api';
import type { AlterarSenhaPayload } from '@/types/configuracoes';

export function MinhaContaTab() {
  const { user } = useAuth();
  const [senhaAtual, setSenhaAtual] = useState('');
  const [novaSenha, setNovaSenha] = useState('');
  const [confirmacaoNovaSenha, setConfirmacaoNovaSenha] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const alterarSenhaMutation = useMutation({
    mutationFn: (payload: AlterarSenhaPayload) =>
      apiFetch<{ ok: boolean }>('/api/auth/alterar-senha', {
        method: 'PATCH',
        body: payload,
      }),
    onSuccess: () => {
      setSenhaAtual('');
      setNovaSenha('');
      setConfirmacaoNovaSenha('');
      setErrorMessage(null);
      setSuccessMessage('Senha alterada com sucesso.');
    },
    onError: (error) => {
      setSuccessMessage(null);
      if (error instanceof ApiError) {
        const firstFieldError = error.details
          ? Object.values(error.details).flat()[0]
          : undefined;
        setErrorMessage(firstFieldError ?? error.message);
      } else {
        setErrorMessage('Não foi possível alterar a senha. Tente novamente.');
      }
    },
  });

  if (!user) return null;

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!senhaAtual.trim()) {
      setErrorMessage('Informe sua senha atual.');
      return;
    }
    if (novaSenha.length < 6) {
      setErrorMessage('A nova senha deve ter ao menos 6 caracteres.');
      return;
    }
    if (novaSenha !== confirmacaoNovaSenha) {
      setErrorMessage('A confirmação da nova senha não confere.');
      return;
    }

    alterarSenhaMutation.mutate({
      senhaAtual,
      novaSenha,
      confirmacaoNovaSenha,
    });
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 lg:col-span-5">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-400">
            <UserCircle2 className="h-6 w-6" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Dados da Conta
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Informações do usuário autenticado
            </p>
          </div>
        </div>

        <dl className="mt-5 space-y-3.5 text-sm">
          <div>
            <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">Nome</dt>
            <dd className="mt-0.5 font-medium text-slate-900 dark:text-slate-100">{user.nome}</dd>
          </div>

          <div>
            <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">E-mail</dt>
            <dd className="mt-0.5 break-all font-medium text-slate-900 dark:text-slate-100">
              {user.email}
            </dd>
          </div>

          <div>
            <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">Perfil</dt>
            <dd className="mt-1">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                  user.perfil === 'ADMIN'
                    ? 'bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300'
                    : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                {user.perfil === 'ADMIN' ? 'Administrador (ADMIN)' : 'Operador de Balcão (BALCAO)'}
              </span>
            </dd>
          </div>
        </dl>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 lg:col-span-7">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200">
            <KeyRound className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Alterar Senha
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Use uma senha com pelo menos 6 caracteres
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {errorMessage && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700 dark:border-red-900/70 dark:bg-red-950/50 dark:text-red-300"
            >
              {errorMessage}
            </div>
          )}

          {successMessage && (
            <div
              role="status"
              className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{successMessage}</span>
            </div>
          )}

          <div>
            <label
              htmlFor="senha-atual"
              className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-200"
            >
              Senha atual
            </label>
            <input
              id="senha-atual"
              type="password"
              autoComplete="current-password"
              value={senhaAtual}
              onChange={(event) => setSenhaAtual(event.target.value)}
              required
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-xs focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="nova-senha"
                className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-200"
              >
                Nova senha
              </label>
              <input
                id="nova-senha"
                type="password"
                autoComplete="new-password"
                minLength={6}
                value={novaSenha}
                onChange={(event) => setNovaSenha(event.target.value)}
                required
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-xs focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div>
              <label
                htmlFor="confirmacao-nova-senha"
                className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-200"
              >
                Confirmar nova senha
              </label>
              <input
                id="confirmacao-nova-senha"
                type="password"
                autoComplete="new-password"
                minLength={6}
                value={confirmacaoNovaSenha}
                onChange={(event) => setConfirmacaoNovaSenha(event.target.value)}
                required
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-xs focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="flex justify-end pt-1">
            <button
              type="submit"
              disabled={alterarSenhaMutation.isPending}
              className="inline-flex min-h-10 items-center justify-center rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-brand-fg shadow-xs transition hover:bg-brand-700 disabled:opacity-50 dark:hover:bg-brand-500"
            >
              {alterarSenhaMutation.isPending ? 'Salvando...' : 'Atualizar Senha'}
            </button>
          </div>
        </form>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 lg:col-span-12">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-400">
            <Palette className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Aparência e Cor do Tema
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Escolha o modo de iluminação e a paleta de destaque da interface
            </p>
          </div>
        </div>

        <div className="mt-5 grid gap-5 lg:grid-cols-12">
          <div className="space-y-2 lg:col-span-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Aparência
            </p>
            <ThemeToggle variant="full" />
          </div>

          <div className="space-y-2 lg:col-span-8">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Cor do Tema
            </p>
            <AccentPicker variant="cards" />
          </div>
        </div>
      </section>
    </div>
  );
}
