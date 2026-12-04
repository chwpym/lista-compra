import type { FastifyInstance } from 'fastify';
import { AppError } from '../lib/errors';
import { authenticate, requireRole } from '../plugins/auth';
import {
  listPessoasQuerySchema,
  pessoaBodySchema,
  pessoaIdParamsSchema,
  pessoaStatusBodySchema,
} from '../schemas/pessoas.schemas';
import {
  importarPessoasCsv,
  MODELO_PESSOAS_CSV,
} from '../services/importador-pessoas-csv.service';
import {
  alterarStatusPessoa,
  atualizarPessoa,
  criarPessoa,
  listarPessoas,
  obterPessoaPorId,
} from '../services/pessoas.service';

const MAX_CSV_SIZE_BYTES = 5 * 1024 * 1024;

export async function pessoasRoutes(app: FastifyInstance): Promise<void> {
  app.get('/api/pessoas', { preHandler: [authenticate] }, async (request) => {
    const query = listPessoasQuerySchema.parse(request.query);
    return listarPessoas(query);
  });

  app.get('/api/pessoas/modelo-csv', { preHandler: [authenticate] }, async (_request, reply) => {
    return reply
      .header('Content-Type', 'text/csv; charset=utf-8')
      .header('Content-Disposition', 'attachment; filename="modelo-fornecedores.csv"')
      .send(`\uFEFF${MODELO_PESSOAS_CSV}\r\n`);
  });

  app.post(
    '/api/pessoas/importar-csv',
    { preHandler: [authenticate, requireRole('ADMIN')] },
    async (request) => {
      const file = await request.file();
      if (!file) {
        throw new AppError(
          400,
          'Envie o arquivo CSV no campo multipart "file".',
          'FILE_REQUIRED',
        );
      }

      const buffer = await file.toBuffer();
      if (buffer.length === 0) {
        throw new AppError(400, 'O arquivo CSV enviado está vazio.', 'EMPTY_FILE');
      }
      if (buffer.length > MAX_CSV_SIZE_BYTES) {
        throw new AppError(
          413,
          'O arquivo CSV excede o limite máximo permitido de 5 MB.',
          'FILE_TOO_LARGE',
        );
      }

      return importarPessoasCsv(buffer);
    },
  );

  app.get('/api/pessoas/:id', { preHandler: [authenticate] }, async (request) => {
    const { id } = pessoaIdParamsSchema.parse(request.params);
    const pessoa = await obterPessoaPorId(id);
    return { pessoa };
  });

  app.post('/api/pessoas', { preHandler: [authenticate] }, async (request, reply) => {
    const body = pessoaBodySchema.parse(request.body);
    const pessoa = await criarPessoa(body);
    return reply.status(201).send({ pessoa });
  });

  app.put('/api/pessoas/:id', { preHandler: [authenticate] }, async (request) => {
    const { id } = pessoaIdParamsSchema.parse(request.params);
    const body = pessoaBodySchema.parse(request.body);
    const pessoa = await atualizarPessoa(id, body);
    return { pessoa };
  });

  app.patch('/api/pessoas/:id/status', { preHandler: [authenticate] }, async (request) => {
    const { id } = pessoaIdParamsSchema.parse(request.params);
    const { ativo } = pessoaStatusBodySchema.parse(request.body);
    const pessoa = await alterarStatusPessoa(id, ativo);
    return { pessoa };
  });
}
