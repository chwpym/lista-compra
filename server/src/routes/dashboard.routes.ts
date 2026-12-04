import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { resolveEmpresaIdFromRequest } from '../lib/empresa';
import { authenticate } from '../plugins/auth';
import { obterDashboard } from '../services/dashboard.service';

const dashboardQuerySchema = z.object({
  empresaId: z.string().optional(),
});

export async function dashboardRoutes(app: FastifyInstance): Promise<void> {
  app.get('/api/dashboard', { preHandler: [authenticate] }, async (request) => {
    const query = dashboardQuerySchema.parse(request.query);
    const empresaId = resolveEmpresaIdFromRequest(request, query.empresaId);
    return obterDashboard(empresaId);
  });
}
