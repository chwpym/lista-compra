import type { FastifyInstance } from 'fastify';
import { resolveEmpresaIdFromRequest, resolveOptionalEmpresaIdFromRequest } from '../lib/empresa';
import { AppError } from '../lib/errors';
import { authenticate, requireRole } from '../plugins/auth';
import {
  listProdutosQuerySchema,
  produtoBodySchema,
  produtoFornecedorParamsSchema,
  produtoIdParamsSchema,
  produtoStatusBodySchema,
  sugestoesReposicaoQuerySchema,
} from '../schemas/produtos.schemas';
import { historicoPrecosQuerySchema } from '../schemas/relatorios.schemas';
import { importarProdutosErpTxt } from '../services/importador-erp-txt.service';
import { MODELO_PRODUTOS_CSV } from '../services/importador-produtos-csv';
import { listarSugestoesReposicao } from '../services/produtos-reposicao.service';
import { obterHistoricoPrecosProduto } from '../services/relatorios-compras.service';
import {
  alterarStatusProduto,
  atualizarProduto,
  criarProduto,
  listarProdutos,
  obterProdutoDetalhe,
} from '../services/produtos.service';

export async function produtosRoutes(app: FastifyInstance): Promise<void> {
  app.get('/api/produtos', { preHandler: [authenticate] }, async (request) => {
    const query = listProdutosQuerySchema.parse(request.query);
    return listarProdutos(query);
  });

  app.get('/api/produtos/sugestoes-reposicao', { preHandler: [authenticate] }, async (request) => {
    const query = sugestoesReposicaoQuerySchema.parse(request.query);
    const empresaId = resolveEmpresaIdFromRequest(request, query.empresaId);
    return listarSugestoesReposicao(empresaId, query);
  });

  app.get('/api/produtos/modelo-csv', { preHandler: [authenticate] }, async (_request, reply) => {
    return reply
      .header('Content-Type', 'text/csv; charset=utf-8')
      .header('Content-Disposition', 'attachment; filename="modelo-produtos.csv"')
      .send(`\uFEFF${MODELO_PRODUTOS_CSV}\r\n`);
  });

  app.post(
    '/api/produtos/importar-erp-txt',
    { preHandler: [authenticate, requireRole('ADMIN')] },
    async (request) => {
      const file = await request.file();
      if (!file) {
        throw new AppError(
          400,
          'Envie o arquivo TXT ou CSV no campo multipart "file".',
          'FILE_REQUIRED',
        );
      }

      const buffer = await file.toBuffer();
      if (buffer.length === 0) {
        throw new AppError(400, 'O arquivo enviado está vazio.', 'EMPTY_FILE');
      }

      return importarProdutosErpTxt(buffer, file.filename);
    },
  );

  app.get('/api/produtos/:id', { preHandler: [authenticate] }, async (request) => {
    const { id } = produtoIdParamsSchema.parse(request.params);
    const produto = await obterProdutoDetalhe(id);
    return { produto };
  });

  app.get(
    '/api/produtos/:produtoId/historico-precos',
    { preHandler: [authenticate] },
    async (request) => {
      const { produtoId } = produtoFornecedorParamsSchema.parse(request.params);
      const query = historicoPrecosQuerySchema.parse(request.query);
      const empresaId = resolveOptionalEmpresaIdFromRequest(request, query.empresaId);
      return obterHistoricoPrecosProduto(produtoId, empresaId);
    },
  );

  app.post('/api/produtos', { preHandler: [authenticate] }, async (request, reply) => {
    const body = produtoBodySchema.parse(request.body);
    const produto = await criarProduto(body);
    return reply.status(201).send({ produto });
  });

  app.put('/api/produtos/:id', { preHandler: [authenticate] }, async (request) => {
    const { id } = produtoIdParamsSchema.parse(request.params);
    const body = produtoBodySchema.parse(request.body);
    const produto = await atualizarProduto(id, body);
    return { produto };
  });

  app.patch('/api/produtos/:id/status', { preHandler: [authenticate] }, async (request) => {
    const { id } = produtoIdParamsSchema.parse(request.params);
    const { ativo } = produtoStatusBodySchema.parse(request.body);
    const produto = await alterarStatusProduto(id, ativo);
    return { produto };
  });
}
