import { PerfilUsuario } from '@prisma/client';
import type { FastifyInstance } from 'fastify';
import { AppError } from '../lib/errors';
import { authenticate, requireRole } from '../plugins/auth';
import {
  createUsuarioBodySchema,
  listUsuariosQuerySchema,
  redefinirSenhaBodySchema,
  updateUsuarioBodySchema,
  usuarioIdParamsSchema,
  usuarioStatusBodySchema,
} from '../schemas/usuarios.schemas';
import {
  alterarStatusUsuario,
  atualizarUsuario,
  criarUsuario,
  listarUsuarios,
  redefinirSenhaUsuario,
} from '../services/usuarios.service';

export async function usuariosRoutes(app: FastifyInstance): Promise<void> {
  const adminGuard = { preHandler: [authenticate, requireRole(PerfilUsuario.ADMIN)] };

  app.get('/api/usuarios', adminGuard, async (request) => {
    const query = listUsuariosQuerySchema.parse(request.query);
    const usuarios = await listarUsuarios(query);
    return { usuarios };
  });

  app.post('/api/usuarios', adminGuard, async (request, reply) => {
    const body = createUsuarioBodySchema.parse(request.body);
    const usuario = await criarUsuario(body);
    return reply.status(201).send({ usuario });
  });

  app.put('/api/usuarios/:id', adminGuard, async (request) => {
    const { id } = usuarioIdParamsSchema.parse(request.params);
    const body = updateUsuarioBodySchema.parse(request.body);
    const usuario = await atualizarUsuario(id, body);
    return { usuario };
  });

  app.patch('/api/usuarios/:id/status', adminGuard, async (request) => {
    if (!request.authUser) {
      throw new AppError(401, 'Não autenticado', 'UNAUTHORIZED');
    }
    const { id } = usuarioIdParamsSchema.parse(request.params);
    const { ativo } = usuarioStatusBodySchema.parse(request.body);
    const usuario = await alterarStatusUsuario(id, ativo, request.authUser.id);
    return { usuario };
  });

  app.patch('/api/usuarios/:id/redefinir-senha', adminGuard, async (request) => {
    const { id } = usuarioIdParamsSchema.parse(request.params);
    const { novaSenha } = redefinirSenhaBodySchema.parse(request.body);
    await redefinirSenhaUsuario(id, novaSenha);
    return { ok: true };
  });
}
