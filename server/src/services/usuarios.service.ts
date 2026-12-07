import bcrypt from 'bcryptjs';
import { PerfilUsuario, type Prisma } from '@prisma/client';
import { AppError } from '../lib/errors';
import { prisma } from '../lib/prisma';
import type {
  CreateUsuarioBody,
  ListUsuariosQuery,
  UpdateUsuarioBody,
} from '../schemas/usuarios.schemas';

export interface UsuarioPublicoDto {
  id: string;
  nome: string;
  email: string;
  perfil: PerfilUsuario;
  ativo: boolean;
  createdAt: string;
  updatedAt: string;
}

const USUARIO_PUBLIC_SELECT = {
  id: true,
  nome: true,
  email: true,
  perfil: true,
  ativo: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.UsuarioSelect;

type UsuarioSelectedRow = Prisma.UsuarioGetPayload<{ select: typeof USUARIO_PUBLIC_SELECT }>;

function serializeUsuario(row: UsuarioSelectedRow): UsuarioPublicoDto {
  return {
    id: row.id,
    nome: row.nome,
    email: row.email,
    perfil: row.perfil,
    ativo: row.ativo,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

/** Normaliza e-mail para armazenamento e comparação (trim + lowercase). */
export function normalizarEmail(email: string): string {
  return email.trim().toLowerCase();
}

/** Valida se o perfil do usuário pode ser alterado sem deixar o sistema sem ADMIN ativo. */
export function validarAlteracaoPerfilUsuario(params: {
  usuarioAlvo: { id: string; perfil: PerfilUsuario; ativo: boolean };
  novoPerfil: PerfilUsuario;
  totalAdminsAtivos: number;
}): void {
  const { usuarioAlvo, novoPerfil, totalAdminsAtivos } = params;
  if (
    usuarioAlvo.ativo &&
    usuarioAlvo.perfil === PerfilUsuario.ADMIN &&
    novoPerfil !== PerfilUsuario.ADMIN &&
    totalAdminsAtivos <= 1
  ) {
    throw new AppError(
      400,
      'Não é possível rebaixar o único administrador ativo do sistema.',
      'LAST_ADMIN_PROTECTED',
    );
  }
}

/** Valida travas de segurança ao ativar/inativar um usuário. */
export function validarAlteracaoStatusUsuario(params: {
  usuarioAlvo: { id: string; perfil: PerfilUsuario; ativo: boolean };
  novoAtivo: boolean;
  usuarioLogadoId: string;
  totalAdminsAtivos: number;
}): void {
  const { usuarioAlvo, novoAtivo, usuarioLogadoId, totalAdminsAtivos } = params;

  if (!novoAtivo && usuarioAlvo.id === usuarioLogadoId) {
    throw new AppError(400, 'Você não pode inativar a própria conta.', 'SELF_DEACTIVATION_FORBIDDEN');
  }

  if (
    !novoAtivo &&
    usuarioAlvo.ativo &&
    usuarioAlvo.perfil === PerfilUsuario.ADMIN &&
    totalAdminsAtivos <= 1
  ) {
    throw new AppError(
      400,
      'Não é possível inativar o único administrador ativo do sistema.',
      'LAST_ADMIN_PROTECTED',
    );
  }
}

export async function listarUsuarios(query: ListUsuariosQuery): Promise<UsuarioPublicoDto[]> {
  const where: Prisma.UsuarioWhereInput = {};

  if (query.ativo === 'true') {
    where.ativo = true;
  } else if (query.ativo === 'false') {
    where.ativo = false;
  }

  const termo = query.q?.trim();
  if (termo) {
    where.OR = [
      { nome: { contains: termo, mode: 'insensitive' } },
      { email: { contains: termo, mode: 'insensitive' } },
    ];
  }

  const rows = await prisma.usuario.findMany({
    where,
    orderBy: [{ ativo: 'desc' }, { nome: 'asc' }],
    select: USUARIO_PUBLIC_SELECT,
  });

  return rows.map(serializeUsuario);
}

export async function criarUsuario(body: CreateUsuarioBody): Promise<UsuarioPublicoDto> {
  const email = normalizarEmail(body.email);

  const existente = await prisma.usuario.findUnique({
    where: { email },
    select: { id: true },
  });

  if (existente) {
    throw new AppError(
      409,
      'Já existe um usuário cadastrado com este e-mail.',
      'EMAIL_DUPLICADO',
    );
  }

  const senhaHash = await bcrypt.hash(body.senha, 10);

  const created = await prisma.usuario.create({
    data: {
      nome: body.nome.trim(),
      email,
      senhaHash,
      perfil: body.perfil,
      ativo: true,
    },
    select: USUARIO_PUBLIC_SELECT,
  });

  return serializeUsuario(created);
}

export async function atualizarUsuario(
  id: string,
  body: UpdateUsuarioBody,
): Promise<UsuarioPublicoDto> {
  const email = normalizarEmail(body.email);

  const updated = await prisma.$transaction(async (tx) => {
    const alvo = await tx.usuario.findUnique({
      where: { id },
      select: { id: true, email: true, perfil: true, ativo: true },
    });

    if (!alvo) {
      throw new AppError(404, 'Usuário não encontrado.', 'NOT_FOUND');
    }

    if (email !== alvo.email) {
      const emailEmUso = await tx.usuario.findUnique({
        where: { email },
        select: { id: true },
      });
      if (emailEmUso && emailEmUso.id !== id) {
        throw new AppError(
          409,
          'Já existe um usuário cadastrado com este e-mail.',
          'EMAIL_DUPLICADO',
        );
      }
    }

    if (alvo.ativo && alvo.perfil === PerfilUsuario.ADMIN && body.perfil !== PerfilUsuario.ADMIN) {
      const totalAdminsAtivos = await tx.usuario.count({
        where: { perfil: PerfilUsuario.ADMIN, ativo: true },
      });
      validarAlteracaoPerfilUsuario({
        usuarioAlvo: alvo,
        novoPerfil: body.perfil,
        totalAdminsAtivos,
      });
    }

    return tx.usuario.update({
      where: { id },
      data: {
        nome: body.nome.trim(),
        email,
        perfil: body.perfil,
      },
      select: USUARIO_PUBLIC_SELECT,
    });
  });

  return serializeUsuario(updated);
}

export async function alterarStatusUsuario(
  id: string,
  ativo: boolean,
  usuarioLogadoId: string,
): Promise<UsuarioPublicoDto> {
  const updated = await prisma.$transaction(async (tx) => {
    const alvo = await tx.usuario.findUnique({
      where: { id },
      select: { id: true, perfil: true, ativo: true },
    });

    if (!alvo) {
      throw new AppError(404, 'Usuário não encontrado.', 'NOT_FOUND');
    }

    const totalAdminsAtivos =
      !ativo && alvo.ativo && alvo.perfil === PerfilUsuario.ADMIN
        ? await tx.usuario.count({ where: { perfil: PerfilUsuario.ADMIN, ativo: true } })
        : 0;

    validarAlteracaoStatusUsuario({
      usuarioAlvo: alvo,
      novoAtivo: ativo,
      usuarioLogadoId,
      totalAdminsAtivos,
    });

    return tx.usuario.update({
      where: { id },
      data: { ativo },
      select: USUARIO_PUBLIC_SELECT,
    });
  });

  return serializeUsuario(updated);
}

export async function redefinirSenhaUsuario(id: string, novaSenha: string): Promise<void> {
  const alvo = await prisma.usuario.findUnique({
    where: { id },
    select: { id: true },
  });

  if (!alvo) {
    throw new AppError(404, 'Usuário não encontrado.', 'NOT_FOUND');
  }

  const senhaHash = await bcrypt.hash(novaSenha, 10);
  await prisma.usuario.update({
    where: { id },
    data: { senhaHash },
  });
}
