import { PapelPessoa, Prisma } from '@prisma/client';
import { normalizeOptionalString, onlyDigits } from '../lib/documento';
import { AppError } from '../lib/errors';
import { prisma } from '../lib/prisma';
import { escapeLikePattern } from '../lib/sql-search';
import type { ListPessoasQuery, PessoaBody } from '../schemas/pessoas.schemas';

export const pessoaSelect = {
  id: true,
  codigoErp: true,
  tipo: true,
  papel: true,
  documento: true,
  razaoSocial: true,
  nomeFantasia: true,
  telefone: true,
  email: true,
  cep: true,
  logradouro: true,
  numero: true,
  complemento: true,
  bairro: true,
  cidade: true,
  uf: true,
  ativo: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.PessoaSelect;

function normalizeCep(value: string | null | undefined): string | null {
  const normalized = normalizeOptionalString(value);
  if (!normalized) return null;
  const digits = onlyDigits(normalized);
  return digits.length === 8 ? digits : null;
}

function normalizeUf(value: string | null | undefined): string | null {
  const normalized = normalizeOptionalString(value);
  return normalized ? normalized.toUpperCase() : null;
}

function resolvePapelFilter(papel: PapelPessoa): PapelPessoa[] {
  if (papel === PapelPessoa.FORNECEDOR) {
    return [PapelPessoa.FORNECEDOR, PapelPessoa.AMBOS];
  }
  if (papel === PapelPessoa.CLIENTE) {
    return [PapelPessoa.CLIENTE, PapelPessoa.AMBOS];
  }
  return [PapelPessoa.AMBOS];
}

async function listarPessoasContainsPriorizado(query: ListPessoasQuery, q: string) {
  const { page, pageSize, papel, tipo, ativo } = query;
  const escaped = escapeLikePattern(q);
  const containsPattern = `%${escaped}%`;
  const prefixPattern = `${escaped}%`;
  const digits = onlyDigits(q);

  const searchBranches: Prisma.Sql[] = [
    Prisma.sql`p."razaoSocial" ILIKE ${containsPattern} ESCAPE '\'`,
    Prisma.sql`COALESCE(p."nomeFantasia", '') ILIKE ${containsPattern} ESCAPE '\'`,
    Prisma.sql`p."documento" ILIKE ${containsPattern} ESCAPE '\'`,
    Prisma.sql`COALESCE(p."codigoErp", '') ILIKE ${containsPattern} ESCAPE '\'`,
  ];
  if (digits.length > 0) {
    const digitsPattern = `%${escapeLikePattern(digits)}%`;
    searchBranches.push(Prisma.sql`p."documento" ILIKE ${digitsPattern} ESCAPE '\'`);
  }

  const conditions: Prisma.Sql[] = [Prisma.sql`(${Prisma.join(searchBranches, ' OR ')})`];

  if (ativo === 'true') conditions.push(Prisma.sql`p."ativo" = true`);
  else if (ativo === 'false') conditions.push(Prisma.sql`p."ativo" = false`);

  if (tipo) conditions.push(Prisma.sql`p."tipo" = ${tipo}::"TipoPessoa"`);

  if (papel) {
    const papeis = resolvePapelFilter(papel);
    const papelLiterals = papeis.map((p) => Prisma.sql`${p}::"PapelPessoa"`);
    conditions.push(Prisma.sql`p."papel" IN (${Prisma.join(papelLiterals, ', ')})`);
  }

  const whereSql = Prisma.join(conditions, ' AND ');
  const skip = (page - 1) * pageSize;

  const [countRows, idRows] = await prisma.$transaction([
    prisma.$queryRaw<Array<{ total: number }>>(
      Prisma.sql`SELECT COUNT(*)::int AS total FROM "pessoas" p WHERE ${whereSql}`,
    ),
    prisma.$queryRaw<Array<{ id: string }>>(
      Prisma.sql`
        SELECT p."id"
        FROM "pessoas" p
        WHERE ${whereSql}
        ORDER BY
          p."ativo" DESC,
          CASE
            WHEN p."razaoSocial" ILIKE ${prefixPattern} ESCAPE '\'
              OR COALESCE(p."nomeFantasia", '') ILIKE ${prefixPattern} ESCAPE '\'
              OR COALESCE(p."codigoErp", '') ILIKE ${prefixPattern} ESCAPE '\'
            THEN 0
            ELSE 1
          END ASC,
          p."razaoSocial" ASC
        LIMIT ${pageSize} OFFSET ${skip}
      `,
    ),
  ]);

  const total = Number(countRows[0]?.total ?? 0);
  const orderedIds = idRows.map((row) => row.id);
  type PessoaDto = Prisma.PessoaGetPayload<{ select: typeof pessoaSelect }>;
  let items: PessoaDto[] = [];

  if (orderedIds.length > 0) {
    const found = await prisma.pessoa.findMany({
      where: { id: { in: orderedIds } },
      select: pessoaSelect,
    });
    const byId = new Map(found.map((item) => [item.id, item]));
    items = orderedIds
      .map((id) => byId.get(id))
      .filter((item): item is PessoaDto => Boolean(item));
  }

  return {
    items,
    pagination: {
      page,
      pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    },
  };
}

export async function listarPessoas(query: ListPessoasQuery) {
  const { page, pageSize, q, modoBusca, papel, tipo, ativo } = query;

  if (q && q.length > 0 && modoBusca === 'contains') {
    return listarPessoasContainsPriorizado(query, q);
  }

  const where: Prisma.PessoaWhereInput = {};
  if (ativo === 'true') where.ativo = true;
  else if (ativo === 'false') where.ativo = false;
  if (tipo) where.tipo = tipo;

  if (papel === PapelPessoa.FORNECEDOR) {
    where.papel = { in: [PapelPessoa.FORNECEDOR, PapelPessoa.AMBOS] };
  } else if (papel === PapelPessoa.CLIENTE) {
    where.papel = { in: [PapelPessoa.CLIENTE, PapelPessoa.AMBOS] };
  } else if (papel === PapelPessoa.AMBOS) {
    where.papel = PapelPessoa.AMBOS;
  }

  if (q && q.length > 0 && modoBusca === 'startsWith') {
    const digits = onlyDigits(q);
    const orConditions: Prisma.PessoaWhereInput[] = [
      { razaoSocial: { startsWith: q, mode: 'insensitive' } },
      { nomeFantasia: { startsWith: q, mode: 'insensitive' } },
      { documento: { startsWith: q, mode: 'insensitive' } },
      { codigoErp: { startsWith: q, mode: 'insensitive' } },
    ];
    if (digits.length > 0) {
      orConditions.push({ documento: { startsWith: digits } });
    }
    where.OR = orConditions;
  }

  const skip = (page - 1) * pageSize;

  const [total, items] = await prisma.$transaction([
    prisma.pessoa.count({ where }),
    prisma.pessoa.findMany({
      where,
      select: pessoaSelect,
      orderBy: [{ ativo: 'desc' }, { razaoSocial: 'asc' }],
      skip,
      take: pageSize,
    }),
  ]);

  return {
    items,
    pagination: {
      page,
      pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    },
  };
}

export async function obterPessoaPorId(id: string) {
  const pessoa = await prisma.pessoa.findUnique({
    where: { id },
    select: pessoaSelect,
  });
  if (!pessoa) throw new AppError(404, 'Pessoa não encontrada', 'NOT_FOUND');
  return pessoa;
}

export async function criarPessoa(body: PessoaBody) {
  const documento = onlyDigits(body.documento);
  const codigoErp = normalizeOptionalString(body.codigoErp);

  const existingDoc = await prisma.pessoa.findUnique({
    where: { documento },
    select: { id: true },
  });
  if (existingDoc) {
    throw new AppError(409, 'Já existe um cadastro com este CPF/CNPJ', 'DOCUMENTO_DUPLICADO');
  }

  if (codigoErp) {
    const existingErp = await prisma.pessoa.findUnique({
      where: { codigoErp },
      select: { id: true },
    });
    if (existingErp) {
      throw new AppError(409, 'Já existe um cadastro com este Código ERP', 'CODIGO_ERP_DUPLICADO');
    }
  }

  return prisma.pessoa.create({
    data: {
      codigoErp,
      tipo: body.tipo,
      papel: body.papel,
      documento,
      razaoSocial: body.razaoSocial.trim(),
      nomeFantasia: normalizeOptionalString(body.nomeFantasia),
      telefone: normalizeOptionalString(body.telefone),
      email: normalizeOptionalString(body.email),
      cep: normalizeCep(body.cep),
      logradouro: normalizeOptionalString(body.logradouro),
      numero: normalizeOptionalString(body.numero),
      complemento: normalizeOptionalString(body.complemento),
      bairro: normalizeOptionalString(body.bairro),
      cidade: normalizeOptionalString(body.cidade),
      uf: normalizeUf(body.uf),
      ativo: body.ativo ?? true,
    },
    select: pessoaSelect,
  });
}

export async function atualizarPessoa(id: string, body: PessoaBody) {
  const documento = onlyDigits(body.documento);
  const codigoErp = normalizeOptionalString(body.codigoErp);

  const current = await prisma.pessoa.findUnique({
    where: { id },
    select: { id: true },
  });
  if (!current) throw new AppError(404, 'Pessoa não encontrada', 'NOT_FOUND');

  const conflictDoc = await prisma.pessoa.findFirst({
    where: { documento, NOT: { id } },
    select: { id: true },
  });
  if (conflictDoc) {
    throw new AppError(409, 'Já existe outro cadastro com este CPF/CNPJ', 'DOCUMENTO_DUPLICADO');
  }

  if (codigoErp) {
    const conflictErp = await prisma.pessoa.findFirst({
      where: { codigoErp, NOT: { id } },
      select: { id: true },
    });
    if (conflictErp) {
      throw new AppError(409, 'Já existe outro cadastro com este Código ERP', 'CODIGO_ERP_DUPLICADO');
    }
  }

  return prisma.pessoa.update({
    where: { id },
    data: {
      codigoErp,
      tipo: body.tipo,
      papel: body.papel,
      documento,
      razaoSocial: body.razaoSocial.trim(),
      nomeFantasia: normalizeOptionalString(body.nomeFantasia),
      telefone: normalizeOptionalString(body.telefone),
      email: normalizeOptionalString(body.email),
      cep: normalizeCep(body.cep),
      logradouro: normalizeOptionalString(body.logradouro),
      numero: normalizeOptionalString(body.numero),
      complemento: normalizeOptionalString(body.complemento),
      bairro: normalizeOptionalString(body.bairro),
      cidade: normalizeOptionalString(body.cidade),
      uf: normalizeUf(body.uf),
      ...(body.ativo !== undefined ? { ativo: body.ativo } : {}),
    },
    select: pessoaSelect,
  });
}

export async function alterarStatusPessoa(id: string, ativo: boolean) {
  const existing = await prisma.pessoa.findUnique({
    where: { id },
    select: { id: true },
  });
  if (!existing) throw new AppError(404, 'Pessoa não encontrada', 'NOT_FOUND');

  return prisma.pessoa.update({
    where: { id },
    data: { ativo },
    select: pessoaSelect,
  });
}
