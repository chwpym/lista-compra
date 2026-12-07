import { PerfilUsuario } from '@prisma/client';
import { z } from 'zod';

export const usuarioIdParamsSchema = z.object({
  id: z.string().uuid('ID de usuário inválido'),
});

export const listUsuariosQuerySchema = z.object({
  q: z.string().trim().optional(),
  ativo: z.enum(['true', 'false', 'all']).default('true'),
});

export const createUsuarioBodySchema = z.object({
  nome: z
    .string()
    .trim()
    .min(2, 'Nome deve ter ao menos 2 caracteres')
    .max(120, 'Nome muito longo'),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email('E-mail inválido')
    .max(160, 'E-mail muito longo'),
  senha: z
    .string()
    .min(6, 'A senha deve ter ao menos 6 caracteres')
    .max(128, 'A senha é muito longa'),
  perfil: z.nativeEnum(PerfilUsuario).default(PerfilUsuario.BALCAO),
});

export const updateUsuarioBodySchema = z.object({
  nome: z
    .string()
    .trim()
    .min(2, 'Nome deve ter ao menos 2 caracteres')
    .max(120, 'Nome muito longo'),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email('E-mail inválido')
    .max(160, 'E-mail muito longo'),
  perfil: z.nativeEnum(PerfilUsuario),
});

export const usuarioStatusBodySchema = z.object({
  ativo: z.boolean(),
});

export const redefinirSenhaBodySchema = z.object({
  novaSenha: z
    .string()
    .min(6, 'A nova senha deve ter ao menos 6 caracteres')
    .max(128, 'A nova senha é muito longa'),
});

export type ListUsuariosQuery = z.infer<typeof listUsuariosQuerySchema>;
export type CreateUsuarioBody = z.infer<typeof createUsuarioBodySchema>;
export type UpdateUsuarioBody = z.infer<typeof updateUsuarioBodySchema>;
