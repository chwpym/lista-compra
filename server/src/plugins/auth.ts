import cookie from '@fastify/cookie';
import jwt from '@fastify/jwt';
import { PerfilUsuario } from '@prisma/client';
import type { FastifyInstance, preHandlerHookHandler } from 'fastify';
import { AUTH_COOKIE_NAME, env } from '../config/env';
import { AppError } from '../lib/errors';
import { prisma } from '../lib/prisma';

export interface AuthUser {
  id: string;
  nome: string;
  email: string;
  perfil: PerfilUsuario;
}

interface JwtPayload {
  sub: string;
  email: string;
  perfil: PerfilUsuario;
  nome: string;
}

declare module '@fastify/jwt' {
  interface FastifyJWT {
    payload: JwtPayload;
    user: JwtPayload;
  }
}

declare module 'fastify' {
  interface FastifyRequest {
    authUser: AuthUser | null;
  }
}

export async function registerAuthPlugins(app: FastifyInstance): Promise<void> {
  await app.register(cookie);
  await app.register(jwt, {
    secret: env.JWT_SECRET,
    cookie: {
      cookieName: AUTH_COOKIE_NAME,
      signed: false,
    },
    sign: {
      expiresIn: '7d',
    },
  });

  app.decorateRequest('authUser', null);
}

export const authenticate: preHandlerHookHandler = async (request) => {
  try {
    await request.jwtVerify();
  } catch {
    throw new AppError(401, 'Não autenticado', 'UNAUTHORIZED');
  }

  const payload = request.user;
  const usuario = await prisma.usuario.findUnique({
    where: { id: payload.sub },
    select: {
      id: true,
      nome: true,
      email: true,
      perfil: true,
      ativo: true,
    },
  });

  if (!usuario || !usuario.ativo) {
    throw new AppError(401, 'Sessão inválida ou usuário inativo', 'UNAUTHORIZED');
  }

  request.authUser = {
    id: usuario.id,
    nome: usuario.nome,
    email: usuario.email,
    perfil: usuario.perfil,
  };
};

export function requireRole(...roles: PerfilUsuario[]): preHandlerHookHandler {
  return async (request) => {
    if (!request.authUser) {
      throw new AppError(401, 'Não autenticado', 'UNAUTHORIZED');
    }

    if (!roles.includes(request.authUser.perfil)) {
      throw new AppError(403, 'Sem permissão para acessar este recurso', 'FORBIDDEN');
    }
  };
}
