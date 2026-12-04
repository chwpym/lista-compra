import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { authenticate } from '../plugins/auth';
import { consultarCep, consultarCnpj } from '../services/consultas-externas.service';

const cnpjParamsSchema = z.object({
  cnpj: z.string().trim().min(1, 'CNPJ é obrigatório').max(30),
});

const cepParamsSchema = z.object({
  cep: z.string().trim().min(1, 'CEP é obrigatório').max(20),
});

export async function consultasRoutes(app: FastifyInstance): Promise<void> {
  app.get('/api/consultas/cnpj/:cnpj', { preHandler: [authenticate] }, async (request) => {
    const { cnpj } = cnpjParamsSchema.parse(request.params);
    const dados = await consultarCnpj(cnpj);
    return { dados };
  });

  app.get('/api/consultas/cep/:cep', { preHandler: [authenticate] }, async (request) => {
    const { cep } = cepParamsSchema.parse(request.params);
    const dados = await consultarCep(cep);
    return { dados };
  });
}
