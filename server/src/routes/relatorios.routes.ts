import type { FastifyInstance } from 'fastify';
import { resolveEmpresaIdFromRequest } from '../lib/empresa';
import { authenticate } from '../plugins/auth';
import { relatorioComprasQuerySchema } from '../schemas/relatorios.schemas';
import {
  exportarCsvRelatorioCompras,
  obterRelatorioCompras,
} from '../services/relatorios-compras.service';

export async function relatoriosRoutes(app: FastifyInstance): Promise<void> {
  app.get('/api/relatorios/compras', { preHandler: [authenticate] }, async (request) => {
    const query = relatorioComprasQuerySchema.parse(request.query);
    const empresaId = resolveEmpresaIdFromRequest(request, query.empresaId);
    return obterRelatorioCompras(empresaId, query);
  });

  app.get('/api/relatorios/compras/csv', { preHandler: [authenticate] }, async (request, reply) => {
    const query = relatorioComprasQuerySchema.parse(request.query);
    const empresaId = resolveEmpresaIdFromRequest(request, query.empresaId);
    const { filename, csv } = await exportarCsvRelatorioCompras(empresaId, query);

    return reply
      .header('Content-Type', 'text/csv; charset=utf-8')
      .header('Content-Disposition', `attachment; filename="${filename}"`)
      .send(csv);
  });
}
