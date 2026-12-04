import type { FastifyInstance } from 'fastify';
import {
  resolveEmpresaIdFromRequest,
  resolveOptionalEmpresaIdFromRequest,
} from '../lib/empresa';
import { AppError } from '../lib/errors';
import { authenticate } from '../plugins/auth';
import {
  cancelarListaItemBodySchema,
  createListaItemBodySchema,
  createListaLoteBodySchema,
  listaItemIdParamsSchema,
  listListaQuerySchema,
  resumoListaQuerySchema,
  updateListaItemBodySchema,
} from '../schemas/lista-compra.schemas';
import { criarItensListaLote } from '../services/lista-compra-lote.service';
import {
  atualizarItemListaCompra,
  cancelarItemListaCompra,
  criarItemListaCompra,
  listarItensListaCompra,
  obterResumoListaCompra,
} from '../services/lista-compra.service';

export async function listaCompraRoutes(app: FastifyInstance): Promise<void> {
  app.get('/api/lista-compra', { preHandler: [authenticate] }, async (request) => {
    const query = listListaQuerySchema.parse(request.query);
    const empresaId = resolveEmpresaIdFromRequest(request, query.empresaId);
    return listarItensListaCompra(empresaId, query);
  });

  app.get('/api/lista-compra/resumo', { preHandler: [authenticate] }, async (request) => {
    const query = resumoListaQuerySchema.parse(request.query);
    const empresaId = resolveEmpresaIdFromRequest(request, query.empresaId);
    return obterResumoListaCompra(empresaId);
  });

  app.post('/api/lista-compra', { preHandler: [authenticate] }, async (request, reply) => {
    if (!request.authUser) {
      throw new AppError(401, 'Não autenticado', 'UNAUTHORIZED');
    }

    const body = createListaItemBodySchema.parse(request.body);
    const empresaId = resolveEmpresaIdFromRequest(request, body.empresaId);
    const item = await criarItemListaCompra(empresaId, request.authUser.id, body);
    return reply.status(201).send({ item });
  });

  app.post('/api/lista-compra/lote', { preHandler: [authenticate] }, async (request, reply) => {
    if (!request.authUser) {
      throw new AppError(401, 'Não autenticado', 'UNAUTHORIZED');
    }

    const body = createListaLoteBodySchema.parse(request.body);
    const empresaId = resolveEmpresaIdFromRequest(request, body.empresaId);
    const result = await criarItensListaLote(empresaId, request.authUser.id, body);
    return reply.status(201).send(result);
  });

  app.put('/api/lista-compra/:id', { preHandler: [authenticate] }, async (request) => {
    const { id } = listaItemIdParamsSchema.parse(request.params);
    const body = updateListaItemBodySchema.parse(request.body);
    const empresaId = resolveOptionalEmpresaIdFromRequest(request, body.empresaId);

    const item = await atualizarItemListaCompra(id, empresaId, body);
    return { item };
  });

  app.patch(
    '/api/lista-compra/:id/cancelar',
    { preHandler: [authenticate] },
    async (request) => {
      const { id } = listaItemIdParamsSchema.parse(request.params);
      const body = cancelarListaItemBodySchema.parse(request.body);
      const empresaId = resolveOptionalEmpresaIdFromRequest(request, body?.empresaId);

      const item = await cancelarItemListaCompra(id, empresaId);
      return { item };
    },
  );
}
