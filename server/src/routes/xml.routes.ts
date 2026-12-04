import type { FastifyInstance } from 'fastify';
import {
  resolveEmpresaIdFromRequest,
  resolveOptionalEmpresaIdFromRequest,
} from '../lib/empresa';
import { AppError } from '../lib/errors';
import { authenticate } from '../plugins/auth';
import {
  confirmarXmlBodySchema,
  getXmlQuerySchema,
  importarXmlFieldsSchema,
  listXmlQuerySchema,
  patchXmlItemBodySchema,
  patchXmlPedidoBodySchema,
  xmlIdParamsSchema,
  xmlItemParamsSchema,
} from '../schemas/xml.schemas';
import { confirmarConferencia } from '../services/xml-conferencia.service';
import { carregarXmlDetalhe, listarXml } from '../services/xml-query.service';
import {
  atualizarItemXml,
  excluirXml,
  importarXml,
  vincularPedidoXml,
} from '../services/xml.service';

const MAX_XML_BYTES = 10 * 1024 * 1024; // 10 MB

export async function xmlRoutes(app: FastifyInstance): Promise<void> {
  app.get('/api/xml', { preHandler: [authenticate] }, async (request) => {
    const query = listXmlQuerySchema.parse(request.query);
    const empresaId = resolveEmpresaIdFromRequest(request, query.empresaId);
    return listarXml(empresaId, query);
  });

  app.post('/api/xml/importar', { preHandler: [authenticate] }, async (request, reply) => {
    if (!request.authUser) {
      throw new AppError(401, 'Não autenticado', 'UNAUTHORIZED');
    }

    let fileBuffer: Buffer | null = null;
    let fileName = '';
    const fields: Record<string, string> = {};

    for await (const part of request.parts()) {
      if (part.type === 'file') {
        if (part.fieldname === 'file' || !fileBuffer) {
          fileName = part.filename ?? '';
          fileBuffer = await part.toBuffer();
        } else {
          await part.toBuffer();
        }
      } else if (typeof part.value === 'string') {
        fields[part.fieldname] = part.value;
      }
    }

    if (!fileBuffer || fileBuffer.length === 0) {
      throw new AppError(400, 'Envie o arquivo XML da NF-e no campo "file".', 'FILE_REQUIRED');
    }
    if (fileBuffer.length > MAX_XML_BYTES) {
      throw new AppError(413, 'O arquivo XML excede o limite máximo de 10 MB.', 'FILE_TOO_LARGE');
    }
    if (fileName && !fileName.toLowerCase().endsWith('.xml')) {
      throw new AppError(400, 'Envie um arquivo com extensão .xml.', 'XML_INVALIDO');
    }

    const parsedFields = importarXmlFieldsSchema.parse(fields);
    const empresaId = resolveEmpresaIdFromRequest(request, parsedFields.empresaId);

    const result = await importarXml({
      empresaId,
      usuarioId: request.authUser.id,
      buffer: fileBuffer,
      pedidoId: parsedFields.pedidoId,
    });
    return reply.status(201).send(result);
  });

  app.get('/api/xml/:id', { preHandler: [authenticate] }, async (request) => {
    const { id } = xmlIdParamsSchema.parse(request.params);
    const query = getXmlQuerySchema.parse(request.query);
    const empresaId = resolveOptionalEmpresaIdFromRequest(request, query.empresaId);
    const xml = await carregarXmlDetalhe(id, empresaId);
    return { xml };
  });

  app.patch('/api/xml/:id/pedido', { preHandler: [authenticate] }, async (request) => {
    const { id } = xmlIdParamsSchema.parse(request.params);
    const body = patchXmlPedidoBodySchema.parse(request.body);
    const empresaId = resolveOptionalEmpresaIdFromRequest(request, body.empresaId);
    const xml = await vincularPedidoXml(id, empresaId, body.pedidoId);
    return { xml };
  });

  app.patch('/api/xml/:id/itens/:itemId', { preHandler: [authenticate] }, async (request) => {
    const { id, itemId } = xmlItemParamsSchema.parse(request.params);
    const body = patchXmlItemBodySchema.parse(request.body);
    const empresaId = resolveOptionalEmpresaIdFromRequest(request, body.empresaId);
    const xml = await atualizarItemXml(id, itemId, empresaId, body);
    return { xml };
  });

  app.delete('/api/xml/:id', { preHandler: [authenticate] }, async (request) => {
    const { id } = xmlIdParamsSchema.parse(request.params);
    const query = getXmlQuerySchema.parse(request.query);
    const empresaId = resolveOptionalEmpresaIdFromRequest(request, query.empresaId);
    return excluirXml(id, empresaId);
  });

  app.post('/api/xml/:id/confirmar', { preHandler: [authenticate] }, async (request) => {
    if (!request.authUser) {
      throw new AppError(401, 'Não autenticado', 'UNAUTHORIZED');
    }
    const { id } = xmlIdParamsSchema.parse(request.params);
    const body = confirmarXmlBodySchema.parse(request.body);
    const empresaId = resolveOptionalEmpresaIdFromRequest(request, body.empresaId);

    return confirmarConferencia({
      xmlId: id,
      empresaId,
      usuarioId: request.authUser.id,
      agora: new Date(),
      itens: body.itens,
      decisoesSaldo: body.decisoesSaldo,
    });
  });
}
