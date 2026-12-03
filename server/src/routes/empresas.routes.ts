import type { FastifyInstance } from 'fastify';
import { prisma } from '../lib/prisma';
import { authenticate } from '../plugins/auth';

export async function empresasRoutes(app: FastifyInstance): Promise<void> {
  app.get('/api/empresas', { preHandler: [authenticate] }, async () => {
    const empresas = await prisma.empresa.findMany({
      where: { ativa: true },
      orderBy: { codigoErp: 'asc' },
      select: {
        id: true,
        codigoErp: true,
        razaoSocial: true,
        cnpj: true,
        ativa: true,
      },
    });

    return { empresas };
  });
}
