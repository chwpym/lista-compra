import { PerfilUsuario } from '@prisma/client';
import type { FastifyInstance } from 'fastify';
import { authenticate, requireRole } from '../plugins/auth';
import {
  empresaBodySchema,
  empresaIdParamsSchema,
  empresaStatusBodySchema,
} from '../schemas/empresas.schemas';
import {
  alterarStatusEmpresa,
  atualizarEmpresa,
  criarEmpresa,
  listarEmpresasAtivas,
  listarTodasEmpresas,
} from '../services/empresas.service';

export async function empresasRoutes(app: FastifyInstance): Promise<void> {
  const adminGuard = { preHandler: [authenticate, requireRole(PerfilUsuario.ADMIN)] };

  app.get('/api/empresas', { preHandler: [authenticate] }, async () => {
    const empresas = await listarEmpresasAtivas();
    return { empresas };
  });

  app.get('/api/empresas/todas', adminGuard, async () => {
    const empresas = await listarTodasEmpresas();
    return { empresas };
  });

  app.post('/api/empresas', adminGuard, async (request, reply) => {
    const body = empresaBodySchema.parse(request.body);
    const empresa = await criarEmpresa(body);
    return reply.status(201).send({ empresa });
  });

  app.put('/api/empresas/:id', adminGuard, async (request) => {
    const { id } = empresaIdParamsSchema.parse(request.params);
    const body = empresaBodySchema.parse(request.body);
    const empresa = await atualizarEmpresa(id, body);
    return { empresa };
  });

  app.patch('/api/empresas/:id/status', adminGuard, async (request) => {
    const { id } = empresaIdParamsSchema.parse(request.params);
    const { ativa } = empresaStatusBodySchema.parse(request.body);
    const empresa = await alterarStatusEmpresa(id, ativa);
    return { empresa };
  });
}
