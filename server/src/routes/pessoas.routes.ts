import type { FastifyInstance } from 'fastify';
import { PapelPessoa, Prisma, TipoPessoa } from '@prisma/client';
import { z } from 'zod';
import {
  isValidCnpj,
  isValidCpf,
  normalizeOptionalString,
  onlyDigits,
} from '../lib/documento';
import { AppError } from '../lib/errors';
import { prisma } from '../lib/prisma';
import { authenticate } from '../plugins/auth';

const idParamsSchema = z.object({
  id: z.string().uuid('ID de pessoa inválido'),
});

const listPessoasQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  q: z.string().trim().optional(),
  papel: z.nativeEnum(PapelPessoa).optional(),
  tipo: z.nativeEnum(TipoPessoa).optional(),
  ativo: z.enum(['true', 'false', 'all']).default('true'),
});

const pessoaBodySchema = z
  .object({
    tipo: z.nativeEnum(TipoPessoa),
    papel: z.nativeEnum(PapelPessoa).default(PapelPessoa.FORNECEDOR),
    documento: z.string().trim().min(1, 'CPF/CNPJ é obrigatório'),
    razaoSocial: z
      .string()
      .trim()
      .min(2, 'Razão Social / Nome deve ter ao menos 2 caracteres')
      .max(200, 'Razão Social / Nome muito longo'),
    nomeFantasia: z.string().max(200).nullable().optional(),
    telefone: z.string().max(30).nullable().optional(),
    email: z
      .string()
      .max(160)
      .nullable()
      .optional()
      .refine(
        (val) => {
          if (!val || val.trim().length === 0) return true;
          return z.string().email().safeParse(val.trim()).success;
        },
        { message: 'E-mail inválido' },
      ),
    ativo: z.boolean().optional(),
  })
  .superRefine((data, ctx) => {
    const digits = onlyDigits(data.documento);
    if (data.tipo === TipoPessoa.PJ) {
      if (!isValidCnpj(digits)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['documento'],
          message: 'CNPJ inválido. Informe 14 dígitos válidos.',
        });
      }
    } else if (!isValidCpf(digits)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['documento'],
        message: 'CPF inválido. Informe 11 dígitos válidos.',
      });
    }
  });

const statusBodySchema = z.object({
  ativo: z.boolean(),
});

const pessoaSelect = {
  id: true,
  tipo: true,
  papel: true,
  documento: true,
  razaoSocial: true,
  nomeFantasia: true,
  telefone: true,
  email: true,
  ativo: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.PessoaSelect;

export async function pessoasRoutes(app: FastifyInstance): Promise<void> {
  app.get('/api/pessoas', { preHandler: [authenticate] }, async (request) => {
    const { page, pageSize, q, papel, tipo, ativo } = listPessoasQuerySchema.parse(request.query);

    const where: Prisma.PessoaWhereInput = {};

    if (ativo === 'true') {
      where.ativo = true;
    } else if (ativo === 'false') {
      where.ativo = false;
    }

    if (tipo) {
      where.tipo = tipo;
    }

    if (papel === PapelPessoa.FORNECEDOR) {
      where.papel = { in: [PapelPessoa.FORNECEDOR, PapelPessoa.AMBOS] };
    } else if (papel === PapelPessoa.CLIENTE) {
      where.papel = { in: [PapelPessoa.CLIENTE, PapelPessoa.AMBOS] };
    } else if (papel === PapelPessoa.AMBOS) {
      where.papel = PapelPessoa.AMBOS;
    }

    if (q && q.length > 0) {
      const digits = onlyDigits(q);
      const orConditions: Prisma.PessoaWhereInput[] = [
        { razaoSocial: { contains: q, mode: 'insensitive' } },
        { nomeFantasia: { contains: q, mode: 'insensitive' } },
        { documento: { contains: q, mode: 'insensitive' } },
      ];
      if (digits.length > 0) {
        orConditions.push({ documento: { contains: digits } });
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
  });

  app.get('/api/pessoas/:id', { preHandler: [authenticate] }, async (request) => {
    const { id } = idParamsSchema.parse(request.params);

    const pessoa = await prisma.pessoa.findUnique({
      where: { id },
      select: pessoaSelect,
    });

    if (!pessoa) {
      throw new AppError(404, 'Pessoa não encontrada', 'NOT_FOUND');
    }

    return { pessoa };
  });

  app.post('/api/pessoas', { preHandler: [authenticate] }, async (request, reply) => {
    const body = pessoaBodySchema.parse(request.body);
    const documento = onlyDigits(body.documento);

    const existing = await prisma.pessoa.findUnique({
      where: { documento },
      select: { id: true },
    });

    if (existing) {
      throw new AppError(409, 'Já existe um cadastro com este CPF/CNPJ', 'DOCUMENTO_DUPLICADO');
    }

    const pessoa = await prisma.pessoa.create({
      data: {
        tipo: body.tipo,
        papel: body.papel,
        documento,
        razaoSocial: body.razaoSocial.trim(),
        nomeFantasia: normalizeOptionalString(body.nomeFantasia),
        telefone: normalizeOptionalString(body.telefone),
        email: normalizeOptionalString(body.email),
        ativo: body.ativo ?? true,
      },
      select: pessoaSelect,
    });

    return reply.status(201).send({ pessoa });
  });

  app.put('/api/pessoas/:id', { preHandler: [authenticate] }, async (request) => {
    const { id } = idParamsSchema.parse(request.params);
    const body = pessoaBodySchema.parse(request.body);
    const documento = onlyDigits(body.documento);

    const current = await prisma.pessoa.findUnique({
      where: { id },
      select: { id: true, ativo: true },
    });

    if (!current) {
      throw new AppError(404, 'Pessoa não encontrada', 'NOT_FOUND');
    }

    const conflict = await prisma.pessoa.findFirst({
      where: {
        documento,
        NOT: { id },
      },
      select: { id: true },
    });

    if (conflict) {
      throw new AppError(
        409,
        'Já existe outro cadastro com este CPF/CNPJ',
        'DOCUMENTO_DUPLICADO',
      );
    }

    const pessoa = await prisma.pessoa.update({
      where: { id },
      data: {
        tipo: body.tipo,
        papel: body.papel,
        documento,
        razaoSocial: body.razaoSocial.trim(),
        nomeFantasia: normalizeOptionalString(body.nomeFantasia),
        telefone: normalizeOptionalString(body.telefone),
        email: normalizeOptionalString(body.email),
        ...(body.ativo !== undefined ? { ativo: body.ativo } : {}),
      },
      select: pessoaSelect,
    });

    return { pessoa };
  });

  app.patch('/api/pessoas/:id/status', { preHandler: [authenticate] }, async (request) => {
    const { id } = idParamsSchema.parse(request.params);
    const { ativo } = statusBodySchema.parse(request.body);

    const existing = await prisma.pessoa.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!existing) {
      throw new AppError(404, 'Pessoa não encontrada', 'NOT_FOUND');
    }

    const pessoa = await prisma.pessoa.update({
      where: { id },
      data: { ativo },
      select: pessoaSelect,
    });

    return { pessoa };
  });
}
