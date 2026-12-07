import { useEffect, useId, useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ModalDialog } from '@/components/ModalDialog';
import { useAuth } from '@/contexts/AuthContext';
import { ApiError, apiFetch } from '@/lib/api';
import type { PerfilUsuario } from '@/types/auth';
import type {
  CreateUsuarioPayload,
  UpdateUsuarioPayload,
  UsuarioAdmin,
} from '@/types/configuracoes';

interface UsuarioModalProps {
  isOpen: boolean;
  usuario: UsuarioAdmin | null;
  onClose: () => void;
}

export function UsuarioModal({ isOpen, usuario, onClose }: UsuarioModalProps) {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const formId = useId();

  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [perfil, setPerfil] = useState<PerfilUsuario>('BALCAO');
  const [senha, setSenha] = useState('');
  const [submitError, setSubmitError] = useState<string | null>(null);

  const isEditing = Boolean(usuario);

  useEffect(() => {
    if (!isOpen) return;
    setNome(usuario?.nome ?? '');
    setEmail(usuario?.email ?? '');
    setPerfil(usuario?.perfil ?? 'BALCAO');
    setSenha('');
    setSubmitError(null);
  }, [isOpen, usuario]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (usuario) {
        const payload: UpdateUsuarioPayload = {
          nome: nome.trim(),
          email: email.trim().toLowerCase(),
          perfil,
        };
        return apiFetch<{ usuario: UsuarioAdmin }>(`/api/usuarios/${usuario.id}`, {
          method: 'PUT',
          body: payload,
        });
      }

      const payload: CreateUsuarioPayload = {
        nome: nome.trim(),
        email: email.trim().toLowerCase(),
        senha,
        perfil,
      };
      return apiFetch<{ usuario: UsuarioAdmin }>('/api/usuarios', {
        method: 'POST',
        body: payload,
      });
    },
    onSuccess: (data) => {
      void queryClient.invalidateQueries({ queryKey: ['usuarios'] });
      if (user && data.usuario.id === user.id) {
        void queryClient.invalidateQueries({ queryKey: ['auth', 'me'] });
      }
      onClose();
    },
    onError: (error) => {
      if (error instanceof ApiError) {
        const firstFieldError = error.details
          ? Object.values(error.details).flat()[0]
          : undefined;
        setSubmitError(firstFieldError ?? error.message);
      } else {
        setSubmitError('Não foi possível salvar o usuário. Tente novamente.');
      }
    },
  });

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    setSubmitError(null);

    if (nome.trim().length < 2) {
      setSubmitError('Informe o nome completo (mínimo 2 caracteres).');
      return;
    }
    if (!email.trim()) {
      setSubmitError('Informe o e-mail do usuário.');
      return;
    }
    if (!isEditing && senha.length < 6) {
      setSubmitError('A senha inicial deve ter ao menos 6 caracteres.');
      return;
    }

    saveMutation.mutate();
  };

  return (
    <ModalDialog
      isOpen={isOpen}
      onClose={onClose}
      size="md"
      title={isEditing ? 'Editar Usuário' : 'Novo Usuário'}
      subtitle={
        isEditing
          ? 'Atualize nome, e-mail ou nível de acesso do operador.'
          : 'Cadastre um novo operador de balcão ou administrador.'
      }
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
            disabled={saveMutation.isPending}
            className="inline-flex min-h-10 items-center justify-center rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-brand-fg shadow-xs transition hover:bg-brand-700 disabled:opacity-50 dark:hover:bg-brand-500"
          >
            {saveMutation.isPending ? 'Salvando...' : isEditing ? 'Salvar Alterações' : 'Criar Usuário'}
          </button>
        </>
      }
    >
      <form id={formId} onSubmit={handleSubmit} className="space-y-4">
        {submitError && (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700 dark:border-red-900/70 dark:bg-red-950/50 dark:text-red-300"
          >
            {submitError}
          </div>
        )}

        <div>
          <label
            htmlFor={`${formId}-nome`}
            className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-200"
          >
            Nome *
          </label>
          <input
            id={`${formId}-nome`}
            type="text"
            value={nome}
            onChange={(event) => setNome(event.target.value)}
            placeholder="Ex.: Carlos Silva"
            required
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-xs focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>

        <div>
          <label
            htmlFor={`${formId}-email`}
            className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-200"
          >
            E-mail *
          </label>
          <input
            id={`${formId}-email`}
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="operador@empresa.com"
            required
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-xs focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>

        <div>
          <label
            htmlFor={`${formId}-perfil`}
            className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-200"
          >
            Perfil de Acesso *
          </label>
          <select
            id={`${formId}-perfil`}
            value={perfil}
            onChange={(event) => setPerfil(event.target.value as PerfilUsuario)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-xs focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            <option value="BALCAO">BALCAO — Operador de Balcão</option>
            <option value="ADMIN">ADMIN — Administrador</option>
          </select>
        </div>

        {!isEditing && (
          <div>
            <label
              htmlFor={`${formId}-senha`}
              className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-200"
            >
              Senha inicial *
            </label>
            <input
              id={`${formId}-senha`}
              type="password"
              autoComplete="new-password"
              minLength={6}
              value={senha}
              onChange={(event) => setSenha(event.target.value)}
              placeholder="Mínimo 6 caracteres"
              required
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-xs focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>
        )}
      </form>
    </ModalDialog>
  );
}
