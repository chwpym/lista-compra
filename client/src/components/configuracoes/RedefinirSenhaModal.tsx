import { useEffect, useId, useState, type FormEvent } from 'react';
import { useMutation } from '@tanstack/react-query';
import { ModalDialog } from '@/components/ModalDialog';
import { ApiError, apiFetch } from '@/lib/api';
import type { UsuarioAdmin } from '@/types/configuracoes';

interface RedefinirSenhaModalProps {
  isOpen: boolean;
  usuario: UsuarioAdmin | null;
  onClose: () => void;
  onSuccess?: (message: string) => void;
}

export function RedefinirSenhaModal({
  isOpen,
  usuario,
  onClose,
  onSuccess,
}: RedefinirSenhaModalProps) {
  const formId = useId();
  const [novaSenha, setNovaSenha] = useState('');
  const [confirmacao, setConfirmacao] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setNovaSenha('');
    setConfirmacao('');
    setErrorMessage(null);
  }, [isOpen, usuario]);

  const resetMutation = useMutation({
    mutationFn: () => {
      if (!usuario) throw new Error('Usuário inválido');
      return apiFetch<{ ok: boolean }>(`/api/usuarios/${usuario.id}/redefinir-senha`, {
        method: 'PATCH',
        body: { novaSenha },
      });
    },
    onSuccess: () => {
      if (usuario) {
        onSuccess?.(`Senha de ${usuario.nome} redefinida com sucesso.`);
      }
      onClose();
    },
    onError: (error) => {
      if (error instanceof ApiError) {
        const firstFieldError = error.details
          ? Object.values(error.details).flat()[0]
          : undefined;
        setErrorMessage(firstFieldError ?? error.message);
      } else {
        setErrorMessage('Não foi possível redefinir a senha.');
      }
    },
  });

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    setErrorMessage(null);

    if (novaSenha.length < 6) {
      setErrorMessage('A nova senha deve ter ao menos 6 caracteres.');
      return;
    }
    if (novaSenha !== confirmacao) {
      setErrorMessage('A confirmação da nova senha não confere.');
      return;
    }

    resetMutation.mutate();
  };

  return (
    <ModalDialog
      isOpen={isOpen}
      onClose={onClose}
      size="md"
      title="Redefinir Senha"
      subtitle={usuario ? `Definir nova senha para ${usuario.nome} (${usuario.email})` : undefined}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-10 items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            Cancelar
          </button>
          <button
            type="submit"
            form={formId}
            disabled={resetMutation.isPending}
            className="inline-flex min-h-10 items-center justify-center rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-brand-fg shadow-xs transition hover:bg-brand-700 disabled:opacity-50 dark:hover:bg-brand-500"
          >
            {resetMutation.isPending ? 'Redefinindo...' : 'Salvar Nova Senha'}
          </button>
        </>
      }
    >
      <form id={formId} onSubmit={handleSubmit} className="space-y-4">
        {errorMessage && (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700 dark:border-red-900/70 dark:bg-red-950/50 dark:text-red-300"
          >
            {errorMessage}
          </div>
        )}

        <div>
          <label
            htmlFor={`${formId}-nova-senha`}
            className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-200"
          >
            Nova senha *
          </label>
          <input
            id={`${formId}-nova-senha`}
            type="password"
            autoComplete="new-password"
            minLength={6}
            value={novaSenha}
            onChange={(event) => setNovaSenha(event.target.value)}
            placeholder="Mínimo 6 caracteres"
            required
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-xs focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>

        <div>
          <label
            htmlFor={`${formId}-confirmacao`}
            className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-200"
          >
            Confirmar nova senha *
          </label>
          <input
            id={`${formId}-confirmacao`}
            type="password"
            autoComplete="new-password"
            minLength={6}
            value={confirmacao}
            onChange={(event) => setConfirmacao(event.target.value)}
            placeholder="Repita a nova senha"
            required
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-xs focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>
      </form>
    </ModalDialog>
  );
}
