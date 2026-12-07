import { KeyRound, Pencil, Power } from 'lucide-react';
import type { UsuarioAdmin } from '@/types/configuracoes';

interface UsuariosListProps {
  usuarios: UsuarioAdmin[];
  currentUserId: string | undefined;
  isUpdatingStatus: boolean;
  onEdit: (usuario: UsuarioAdmin) => void;
  onResetPassword: (usuario: UsuarioAdmin) => void;
  onToggleStatus: (usuario: UsuarioAdmin) => void;
}

export function UsuariosList({
  usuarios,
  currentUserId,
  isUpdatingStatus,
  onEdit,
  onResetPassword,
  onToggleStatus,
}: UsuariosListProps) {
  return (
    <>
      <div className="hidden overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900 md:block">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-400">
            <tr>
              <th className="px-4 py-3">Nome</th>
              <th className="px-4 py-3">E-mail</th>
              <th className="px-4 py-3">Perfil</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
            {usuarios.map((usuario) => {
              const isSelf = currentUserId === usuario.id;
              return (
                <tr
                  key={usuario.id}
                  className="transition hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                >
                  <td className="px-4 py-3 font-medium text-slate-900 dark:text-slate-100">
                    <span>{usuario.nome}</span>
                    {isSelf && (
                      <span className="ml-2 rounded bg-slate-200 px-1.5 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        Você
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{usuario.email}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        usuario.perfil === 'ADMIN'
                          ? 'bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300'
                          : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {usuario.perfil}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        usuario.ativo
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                      }`}
                    >
                      {usuario.ativo ? 'Ativo' : 'Inativo'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => onEdit(usuario)}
                        className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 px-2.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Editar</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onResetPassword(usuario)}
                        className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 px-2.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Senha</span>
                      </button>
                      <button
                        type="button"
                        disabled={(isSelf && usuario.ativo) || isUpdatingStatus}
                        title={
                          isSelf && usuario.ativo
                            ? 'Você não pode inativar a própria conta'
                            : undefined
                        }
                        onClick={() => onToggleStatus(usuario)}
                        className={`inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 text-xs font-medium transition disabled:cursor-not-allowed disabled:opacity-40 ${
                          usuario.ativo
                            ? 'border-red-200 text-red-700 hover:bg-red-50 dark:border-red-900/60 dark:text-red-300 dark:hover:bg-red-950/50'
                            : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50 dark:border-emerald-800 dark:text-emerald-300 dark:hover:bg-emerald-950/50'
                        }`}
                      >
                        <Power className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{usuario.ativo ? 'Inativar' : 'Ativar'}</span>
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="space-y-3 md:hidden">
        {usuarios.map((usuario) => {
          const isSelf = currentUserId === usuario.id;
          return (
            <article
              key={usuario.id}
              className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate font-semibold text-slate-900 dark:text-slate-100">
                    {usuario.nome} {isSelf ? '(Você)' : ''}
                  </p>
                  <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                    {usuario.email}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                      usuario.perfil === 'ADMIN'
                        ? 'bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300'
                        : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {usuario.perfil}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                      usuario.ativo
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                    }`}
                  >
                    {usuario.ativo ? 'Ativo' : 'Inativo'}
                  </span>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onEdit(usuario)}
                  className="inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-700 dark:border-slate-700 dark:text-slate-200"
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Editar</span>
                </button>
                <button
                  type="button"
                  onClick={() => onResetPassword(usuario)}
                  className="inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-700 dark:border-slate-700 dark:text-slate-200"
                >
                  <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Redefinir Senha</span>
                </button>
                <button
                  type="button"
                  disabled={(isSelf && usuario.ativo) || isUpdatingStatus}
                  onClick={() => onToggleStatus(usuario)}
                  className={`inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg border px-3 text-xs font-medium disabled:opacity-40 ${
                    usuario.ativo
                      ? 'border-red-200 text-red-700 dark:border-red-900/60 dark:text-red-300'
                      : 'border-emerald-200 text-emerald-700 dark:border-emerald-800 dark:text-emerald-300'
                  }`}
                >
                  <Power className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{usuario.ativo ? 'Inativar' : 'Ativar'}</span>
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}
