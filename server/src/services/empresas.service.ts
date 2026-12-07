import type { Prisma } from '@prisma/client';
import { isValidCnpj, normalizeOptionalString, onlyDigits } from '../lib/documento';
import { AppError } from '../lib/errors';
import { prisma } from '../lib/prisma';
import type { EmpresaBody } from '../schemas/empresas.schemas';

export interface EmpresaDto {
  id: string;
  codigoErp: string;
  razaoSocial: string;
  cnpj: string | null;
  ativa: boolean;
}

const EMPRESA_SELECT = {
  id: true,
  codigoErp: true,
  razaoSocial: true,
  cnpj: true,
  ativa: true,
} satisfies Prisma.EmpresaSelect;

/** Normaliza CNPJ opcional para 14 dígitos ou null; lança erro HTTP 400 se informado e inválido. */
export function normalizarCnpjOpcional(cnpj: string | null | undefined): string | null {
  const limpo = normalizeOptionalString(cnpj);
  if (!limpo) return null;

  const digits = onlyDigits(limpo);
  if (!isValidCnpj(digits)) {
    throw new AppError(400, 'CNPJ inválido. Informe 14 dígitos válidos.', 'INVALID_CNPJ');
  }

  return digits;
}

/** Impede a inativação da última empresa ativa do sistema. */
export function validarAlteracaoStatusEmpresa(params: {
  empresaAlvo: { id: string; ativa: boolean };
  novaAtiva: boolean;
  totalEmpresasAtivas: number;
}): void {
  const { empresaAlvo, novaAtiva, totalEmpresasAtivas } = params;

  if (!novaAtiva && empresaAlvo.ativa && totalEmpresasAtivas <= 1) {
    throw new AppError(
      400,
      'Não é possível inativar a última empresa ativa do sistema.',
      'LAST_ACTIVE_COMPANY_PROTECTED',
    );
  }
}

export async function listarEmpresasAtivas(): Promise<EmpresaDto[]> {
  return prisma.empresa.findMany({
    where: { ativa: true },
    orderBy: { codigoErp: 'asc' },
    select: EMPRESA_SELECT,
  });
}

export async function listarTodasEmpresas(): Promise<EmpresaDto[]> {
  return prisma.empresa.findMany({
    orderBy: { codigoErp: 'asc' },
    select: EMPRESA_SELECT,
  });
}

export async function criarEmpresa(body: EmpresaBody): Promise<EmpresaDto> {
  const codigoErp = body.codigoErp.trim();
  const cnpj = normalizarCnpjOpcional(body.cnpj);

  const existente = await prisma.empresa.findUnique({
    where: { codigoErp },
    select: { id: true },
  });

  if (existente) {
    throw new AppError(
      409,
      'Já existe uma empresa cadastrada com este código ERP.',
      'CODIGO_ERP_DUPLICADO',
    );
  }

  return prisma.empresa.create({
    data: {
      codigoErp,
      razaoSocial: body.razaoSocial.trim(),
      cnpj,
      ativa: true,
    },
    select: EMPRESA_SELECT,
  });
}

export async function atualizarEmpresa(id: string, body: EmpresaBody): Promise<EmpresaDto> {
  const codigoErp = body.codigoErp.trim();
  const cnpj = normalizarCnpjOpcional(body.cnpj);

  const alvo = await prisma.empresa.findUnique({
    where: { id },
    select: { id: true, codigoErp: true },
  });

  if (!alvo) {
    throw new AppError(404, 'Empresa não encontrada.', 'NOT_FOUND');
  }

  if (codigoErp !== alvo.codigoErp) {
    const conflito = await prisma.empresa.findUnique({
      where: { codigoErp },
      select: { id: true },
    });
    if (conflito && conflito.id !== id) {
      throw new AppError(
        409,
        'Já existe uma empresa cadastrada com este código ERP.',
        'CODIGO_ERP_DUPLICADO',
      );
    }
  }

  return prisma.empresa.update({
    where: { id },
    data: {
      codigoErp,
      razaoSocial: body.razaoSocial.trim(),
      cnpj,
    },
    select: EMPRESA_SELECT,
  });
}

export async function alterarStatusEmpresa(id: string, ativa: boolean): Promise<EmpresaDto> {
  return prisma.$transaction(async (tx) => {
    const alvo = await tx.empresa.findUnique({
      where: { id },
      select: { id: true, ativa: true },
    });

    if (!alvo) {
      throw new AppError(404, 'Empresa não encontrada.', 'NOT_FOUND');
    }

    const totalEmpresasAtivas =
      !ativa && alvo.ativa ? await tx.empresa.count({ where: { ativa: true } }) : 0;

    validarAlteracaoStatusEmpresa({
      empresaAlvo: alvo,
      novaAtiva: ativa,
      totalEmpresasAtivas,
    });

    return tx.empresa.update({
      where: { id },
      data: { ativa },
      select: EMPRESA_SELECT,
    });
  });
}
