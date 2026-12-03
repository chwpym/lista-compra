import type { FastifyInstance } from 'fastify';
import { prisma } from '../lib/prisma';

export async function healthRoutes(app: FastifyInstance): Promise<void> {
  app.get('/api/health', async (request, reply) => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      return reply.status(200).send({
        status: 'ok',
        db: 'connected',
      });
    } catch (error) {
      request.log.error(error, 'Falha na verificação de saúde do PostgreSQL');
      return reply.status(503).send({
        status: 'error',
        db: 'disconnected',
      });
    }
  });
}
