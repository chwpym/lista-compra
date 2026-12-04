import type { FastifyInstance } from 'fastify';
import { authenticate } from '../plugins/auth';
import {
  createVinculoBodySchema,
  produtoFornecedorParamsSchema,
  updateVinculoBodySchema,
  vinculoParamsSchema,
} from '../schemas/produtos.schemas';
import {
  atualizarVinculoProduto,
  criarVinculoProduto,
  listarVinculosProduto,
  removerVinculoProduto,
} from '../services/produto-fornecedores.service';

export async function produtoFornecedoresRoutes(app: FastifyInstance): Promise<void> {
  app.get(
    '/api/produtos/:produtoId/fornecedores',
    { preHandler: [authenticate] },
    async (request) => {
      const { produtoId } = produtoFornecedorParamsSchema.parse(request.params);
      const items = await listarVinculosProduto(produtoId);
      return { items };
    },
  );

  app.post(
    '/api/produtos/:produtoId/fornecedores',
    { preHandler: [authenticate] },
    async (request, reply) => {
      const { produtoId } = produtoFornecedorParamsSchema.parse(request.params);
      const body = createVinculoBodySchema.parse(request.body);
      const vinculo = await criarVinculoProduto(produtoId, body);
      return reply.status(201).send({ vinculo });
    },
  );

  app.put(
    '/api/produtos/:produtoId/fornecedores/:vinculoId',
    { preHandler: [authenticate] },
    async (request) => {
      const { produtoId, vinculoId } = vinculoParamsSchema.parse(request.params);
      const body = updateVinculoBodySchema.parse(request.body);
      const vinculo = await atualizarVinculoProduto(produtoId, vinculoId, body);
      return { vinculo };
    },
  );

  app.delete(
    '/api/produtos/:produtoId/fornecedores/:vinculoId',
    { preHandler: [authenticate] },
    async (request) => {
      const { produtoId, vinculoId } = vinculoParamsSchema.parse(request.params);
      await removerVinculoProduto(produtoId, vinculoId);
      return { ok: true };
    },
  );
}
