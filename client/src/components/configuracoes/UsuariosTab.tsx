import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Plus, Search, Users } from 'lucide-react';
import { RedefinirSenhaModal } from '@/components/configuracoes/RedefinirSenhaModal';
import { UsuarioModal } from '@/components/configuracoes/UsuarioModal';
import { UsuariosList } from '@/components/configuracoes/UsuariosList';
import { useAuth } from '@/contexts/AuthContext';
import { ApiError, apiFetch } from '@/lib/api';
import type { UsuarioAdmin } from '@/types/configuracoes';

export function UsuariosTab() {
  const queryClient = useQueryClient();
  const { user: currentUser } = useAuth();

  const [busca, setBusca] = useState('');
  const [mostrarInativos, setMostrarInativos] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingUsuario, setEditingUsuario] = useState<UsuarioAdmin | null>(null);
  const [resetUsuario, setResetUsuario] = useState<UsuarioAdmin | null>(null);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const [feedbackSuccess, setFeedbackSuccess] = useState<string | null>(null);

  const ativoParam = mostrarInativos ? 'all' : 'true';

  const usuariosQuery = useQuery({
    queryKey: ['usuarios', { q: busca.trim(), ativo: ativoParam }],
    queryFn: async () => {
      const params = new URLSearchParams({ ativo: ativoParam });
      if (busca.trim()) params.set('q', busca.trim());
      const data = await apiFetch<{ usuarios: UsuarioAdmin[] }>(`/api/usuarios?${params}`);
      return data.usuarios;
    },
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, ativo }: { id: string; ativo: boolean }) =>
      apiFetch<{ usuario: UsuarioAdmin }>(`/api/usuarios/${id}/status`, {
        method: 'PATCH',
        body: { ativo },
      }),
    onSuccess: ({ usuario }) => {
      setFeedbackError(null);
      setFeedbackSuccess(
        `Usuário ${usuario.nome} ${usuario.ativo ? 'ativado' : 'inativado'} com sucesso.`,
      );
      void queryClient.invalidateQueries({ queryKey: ['usuarios'] });
    },
    onError: (error) => {
      setFeedbackSuccess(null);
      setFeedbackError(
        error instanceof ApiError
          ? error.message
          : 'Não foi possível alterar o status do usuário.',
      );
    },
  });

  const usuarios = usuariosQuery.data ?? [];

  const handleOpenCreate = () => {
    setFeedbackError(null);
    setFeedbackSuccess(null);
    setEditingUsuario(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (usuario: UsuarioAdmin) => {
    setFeedbackError(null);
    setFeedbackSuccess(null);
    setEditingUsuario(usuario);
    setModalOpen(true);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1 sm:max-w-sm">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={busca}
              onChange={(event) => setBusca(event.target.value)}
              placeholder="Buscar por nome ou e-mail..."
              aria-label="Buscar usuários por nome ou e-mail"
              className="h-10 w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-sm text-slate-900 shadow-xs focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
            <input
              type="checkbox"
              checked={mostrarInativos}
              onChange={(event) => setMostrarInativos(event.target.checked)}
              className="h-4 w-4 rounded border-slate-300 accent-brand-600 focus:ring-brand-500 dark:border-slate-600 dark:bg-slate-800"
            />
            <span>Mostrar inativos</span>
          </label>
        </div>

        <button
          type="button"
          onClick={handleOpenCreate}
          className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-brand-fg shadow-xs transition hover:bg-brand-700 dark:hover:bg-brand-500"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Novo Usuário</span>
        </button>
      </div>

      {feedbackError && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/70 dark:bg-red-950/50 dark:text-red-300"
        >
          {feedbackError}
        </div>
      )}

      {feedbackSuccess && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{feedbackSuccess}</span>
        </div>
      )}

      {usuariosQuery.isLoading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
          Carregando usuários...
        </div>
      ) : usuariosQuery.isError ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center text-sm text-red-700 dark:border-red-900/70 dark:bg-red-950/50 dark:text-red-300">
          Não foi possível carregar os usuários.
        </div>
      ) : usuarios.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-slate-700 dark:bg-slate-900">
          <Users className="h-8 w-8 text-slate-400" aria-hidden="true" />
          <p className="mt-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
            Nenhum usuário encontrado
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Ajuste a busca ou cadastre um novo operador.
          </p>
        </div>
      ) : (
        <UsuariosList
          usuarios={usuarios}
          currentUserId={currentUser?.id}
          isUpdatingStatus={statusMutation.isPending}
          onEdit={handleOpenEdit}
          onResetPassword={setResetUsuario}
          onToggleStatus={(usuario) =>
            statusMutation.mutate({ id: usuario.id, ativo: !usuario.ativo })
          }
        />
      )}

      <UsuarioModal
        isOpen={modalOpen}
        usuario={editingUsuario}
        onClose={() => setModalOpen(false)}
      />

      <RedefinirSenhaModal
        isOpen={Boolean(resetUsuario)}
        usuario={resetUsuario}
        onClose={() => setResetUsuario(null)}
        onSuccess={(msg) => {
          setFeedbackError(null);
          setFeedbackSuccess(msg);
        }}
      />
    </div>
  );
}
