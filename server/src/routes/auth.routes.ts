import bcrypt from 'bcryptjs';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { AUTH_COOKIE_NAME, env } from '../config/env';
import { AppError } from '../lib/errors';
import { prisma } from '../lib/prisma';
import { authenticate } from '../plugins/auth';

const loginBodySchema = z.object({
  email: z.string().trim().toLowerCase().email('E-mail inválido'),
  senha: z.string().min(1, 'Senha obrigatória'),
});

const alterarSenhaBodySchema = z
  .object({
    senhaAtual: z.string().min(1, 'Informe a senha atual'),
    novaSenha: z
      .string()
      .min(6, 'A nova senha deve ter ao menos 6 caracteres')
      .max(128, 'A nova senha é muito longa'),
    confirmacaoNovaSenha: z.string().min(1, 'Confirme a nova senha'),
  })
  .refine((data) => data.novaSenha === data.confirmacaoNovaSenha, {
    message: 'A confirmação da nova senha não confere',
    path: ['confirmacaoNovaSenha'],
  });

function getAuthCookieOptions() {
  return {
    path: '/',
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: env.NODE_ENV === 'production',
    maxAge: 60 * 60 * 24 * 7,
  };
}

export async function authRoutes(app: FastifyInstance): Promise<void> {
  app.post('/api/auth/login', async (request, reply) => {
    const { email, senha } = loginBodySchema.parse(request.body);

    const usuario = await prisma.usuario.findUnique({
      where: { email },
      select: {
        id: true,
        nome: true,
        email: true,
        senhaHash: true,
        perfil: true,
        ativo: true,
      },
    });

    if (!usuario || !usuario.ativo) {
      throw new AppError(401, 'E-mail ou senha inválidos', 'INVALID_CREDENTIALS');
    }

    const senhaValida = await bcrypt.compare(senha, usuario.senhaHash);
    if (!senhaValida) {
      throw new AppError(401, 'E-mail ou senha inválidos', 'INVALID_CREDENTIALS');
    }

    const token = app.jwt.sign({
      sub: usuario.id,
      email: usuario.email,
      perfil: usuario.perfil,
      nome: usuario.nome,
    });

    reply.setCookie(AUTH_COOKIE_NAME, token, getAuthCookieOptions());

    return {
      user: {
        id: usuario.id,
        nome: usuario.nome,
        email: usuario.email,
        perfil: usuario.perfil,
      },
    };
  });

  app.post('/api/auth/logout', async (_request, reply) => {
    reply.clearCookie(AUTH_COOKIE_NAME, {
      path: '/',
      httpOnly: true,
      sameSite: 'lax',
      secure: env.NODE_ENV === 'production',
    });

    return { ok: true };
  });

  app.get('/api/auth/me', { preHandler: [authenticate] }, async (request) => {
    return { user: request.authUser };
  });

  app.patch('/api/auth/alterar-senha', { preHandler: [authenticate] }, async (request) => {
    if (!request.authUser) {
      throw new AppError(401, 'Não autenticado', 'UNAUTHORIZED');
    }

    const { senhaAtual, novaSenha } = alterarSenhaBodySchema.parse(request.body);

    const usuario = await prisma.usuario.findUnique({
      where: { id: request.authUser.id },
      select: {
        id: true,
        senhaHash: true,
      },
    });

    if (!usuario) {
      throw new AppError(404, 'Usuário não encontrado', 'NOT_FOUND');
    }

    const senhaAtualValida = await bcrypt.compare(senhaAtual, usuario.senhaHash);
    if (!senhaAtualValida) {
      throw new AppError(400, 'A senha atual informada está incorreta.', 'INVALID_CURRENT_PASSWORD');
    }

    const novaSenhaHash = await bcrypt.hash(novaSenha, 10);
    await prisma.usuario.update({
      where: { id: usuario.id },
      data: { senhaHash: novaSenhaHash },
    });

    return { ok: true };
  });
}
