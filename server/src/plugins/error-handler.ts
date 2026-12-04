import type { FastifyError, FastifyInstance } from 'fastify';
import { Prisma } from '@prisma/client';
import { ZodError } from 'zod';
import { AppError } from '../lib/errors';

export function registerErrorHandler(app: FastifyInstance): void {
  app.setErrorHandler((error, request, reply) => {
    if (error instanceof ZodError) {
      return reply.status(400).send({
        error: 'Dados inválidos',
        code: 'VALIDATION_ERROR',
        details: error.flatten().fieldErrors,
      });
    }

    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2002') {
        return reply.status(409).send({
          error: 'Registro já existe (violação de unicidade)',
          code: 'CONFLICT',
          fields: error.meta?.target,
        });
      }

      if (error.code === 'P2025') {
        return reply.status(404).send({
          error: 'Registro não encontrado',
          code: 'NOT_FOUND',
        });
      }

      if (error.code === 'P2003') {
        return reply.status(409).send({
          error: 'Operação bloqueada por relacionamento existente',
          code: 'FOREIGN_KEY_CONFLICT',
        });
      }
    }

    if (error instanceof AppError) {
      return reply.status(error.statusCode).send({
        ...(error.extra ?? {}),
        error: error.message,
        code: error.code,
      });
    }

    const fastifyError = error as FastifyError;
    if (fastifyError.code === 'FST_REQ_FILE_TOO_LARGE') {
      return reply.status(413).send({
        error: 'Arquivo excede o limite máximo permitido de 15 MB',
        code: 'FILE_TOO_LARGE',
      });
    }

    if (typeof fastifyError.code === 'string' && fastifyError.code.startsWith('FST_JWT_')) {
      return reply.status(401).send({
        error: 'Não autenticado',
        code: 'UNAUTHORIZED',
      });
    }

    if (
      typeof fastifyError.statusCode === 'number' &&
      fastifyError.statusCode >= 400 &&
      fastifyError.statusCode < 500
    ) {
      return reply.status(fastifyError.statusCode).send({
        error: fastifyError.message,
        code: fastifyError.code ?? 'BAD_REQUEST',
      });
    }

    request.log.error(error);
    return reply.status(500).send({
      error: 'Erro interno do servidor',
      code: 'INTERNAL_SERVER_ERROR',
    });
  });
}
