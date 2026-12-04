import type { FastifyInstance } from 'fastify';
import {
  resolveEmpresaIdFromRequest,
  resolveOptionalEmpresaIdFromRequest,
} from '../lib/empresa';
import { AppError } from '../lib/errors';
import { authenticate } from '../plugins/auth';
import {
  addPedidoItemBodySchema,
  cancelarPedidoBodySchema,
  createPedidoBodySchema,
  getPedidoQuerySchema,
  listPedidosQuerySchema,
  patchPedidoStatusBodySchema,
  pedidoIdParamsSchema,
  pedidoItemParamsSchema,
  sugestoesFornecedorQuerySchema,
} from '../schemas/pedidos.schemas';
import {
  buscarSugestoesFornecedor,
  listarPedidos,
  loadSerializedPedidoDetail,
} from '../services/pedidos-query.service';
import {
  adicionarItemAoPedido,
  cancelarPedido,
  criarPedido,
  removerItemDoPedido,
} from '../services/pedidos.service';

export async function pedidosRoutes(app: FastifyInstance): Promise<void> {
  app.get(
    '/api/pedidos/sugestoes-fornecedor',
    { preHandler: [authenticate] },
    async (request) => {
      const { fornecedorId, produtoIds } = sugestoesFornecedorQuerySchema.parse(
        request.query,
      );
      return buscarSugestoesFornecedor(fornecedorId, produtoIds);
    },
  );

  app.get('/api/pedidos', { preHandler: [authenticate] }, async (request) => {
    const query = listPedidosQuerySchema.parse(request.query);
    const empresaId = resolveEmpresaIdFromRequest(request, query.empresaId);
    return listarPedidos(empresaId, query);
  });

  app.get('/api/pedidos/:id', { preHandler: [authenticate] }, async (request) => {
    const { id } = pedidoIdParamsSchema.parse(request.params);
    const query = getPedidoQuerySchema.parse(request.query);
    const empresaId = resolveOptionalEmpresaIdFromRequest(request, query.empresaId);

    const pedido = await loadSerializedPedidoDetail(id, empresaId);
    return { pedido };
  });

  app.post('/api/pedidos', { preHandler: [authenticate] }, async (request, reply) => {
    if (!request.authUser) {
      throw new AppError(401, 'Não autenticado', 'UNAUTHORIZED');
    }

    const body = createPedidoBodySchema.parse(request.body);
    const empresaId = resolveEmpresaIdFromRequest(request, body.empresaId);

    const pedido = await criarPedido(empresaId, request.authUser.id, body);
    return reply.status(201).send({ pedido });
  });

  app.post(
    '/api/pedidos/:id/cancelar',
    { preHandler: [authenticate] },
    async (request) => {
      const { id } = pedidoIdParamsSchema.parse(request.params);
      const body = cancelarPedidoBodySchema.parse(request.body);
      const empresaId = resolveOptionalEmpresaIdFromRequest(request, body.empresaId);

      return cancelarPedido(id, empresaId, body.devolverItensParaLista);
    },
  );

  app.patch(
    '/api/pedidos/:id/status',
    { preHandler: [authenticate] },
    async (request) => {
      const { id } = pedidoIdParamsSchema.parse(request.params);
      const body = patchPedidoStatusBodySchema.parse(request.body);
      const empresaId = resolveOptionalEmpresaIdFromRequest(request, body.empresaId);

      return cancelarPedido(id, empresaId, body.devolverItensParaLista);
    },
  );

  app.post(
    '/api/pedidos/:id/itens',
    { preHandler: [authenticate] },
    async (request, reply) => {
      const { id } = pedidoIdParamsSchema.parse(request.params);
      const body = addPedidoItemBodySchema.parse(request.body);
      const empresaId = resolveOptionalEmpresaIdFromRequest(request, body.empresaId);

      const pedido = await adicionarItemAoPedido(id, empresaId, body);
      return reply.status(201).send({ pedido });
    },
  );

  app.delete(
    '/api/pedidos/:id/itens/:itemId',
    { preHandler: [authenticate] },
    async (request) => {
      const { id, itemId } = pedidoItemParamsSchema.parse(request.params);
      const query = getPedidoQuerySchema.parse(request.query);
      const empresaId = resolveOptionalEmpresaIdFromRequest(request, query.empresaId);

      const pedido = await removerItemDoPedido(id, itemId, empresaId);
      return { pedido };
    },
  );
}
