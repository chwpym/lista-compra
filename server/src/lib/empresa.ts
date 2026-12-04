import type { FastifyRequest } from 'fastify';
import { z } from 'zod';
import { AppError } from './errors';
import { prisma } from './prisma';

const uuidSchema = z.string().uuid('ID de empresa inválido');

export function resolveEmpresaIdFromRequest(
  request: FastifyRequest,
  explicitEmpresaId?: string | null,
): string {
  const headerRaw = request.headers['x-empresa-id'];
  const headerValue = Array.isArray(headerRaw) ? headerRaw[0] : headerRaw;
  const candidate = explicitEmpresaId?.trim() || headerValue?.trim();

  if (!candidate) {
    throw new AppError(400, 'empresaId é obrigatório.', 'EMPRESA_OBRIGATORIA');
  }

  const parsed = uuidSchema.safeParse(candidate);
  if (!parsed.success) {
    throw new AppError(400, 'empresaId inválido.', 'EMPRESA_INVALIDA');
  }

  return parsed.data;
}

export function resolveOptionalEmpresaIdFromRequest(
  request: FastifyRequest,
  explicitEmpresaId?: string | null,
): string | undefined {
  const headerRaw = request.headers['x-empresa-id'];
  const headerValue = Array.isArray(headerRaw) ? headerRaw[0] : headerRaw;
  const candidate = explicitEmpresaId?.trim() || headerValue?.trim();
  if (!candidate) return undefined;

  const parsed = uuidSchema.safeParse(candidate);
  if (!parsed.success) {
    throw new AppError(400, 'empresaId inválido.', 'EMPRESA_INVALIDA');
  }

  return parsed.data;
}

export async function assertEmpresaAtiva(empresaId: string): Promise<{
  id: string;
  codigoErp: string;
  razaoSocial: string;
}> {
  const empresa = await prisma.empresa.findFirst({
    where: { id: empresaId, ativa: true },
    select: { id: true, codigoErp: true, razaoSocial: true },
  });

  if (!empresa) {
    throw new AppError(
      404,
      'Empresa não encontrada ou inativa.',
      'EMPRESA_NAO_ENCONTRADA',
    );
  }

  return empresa;
}
