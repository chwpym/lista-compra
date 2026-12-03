import type { FastifyInstance } from 'fastify';
import { PapelPessoa, Prisma, type Produto, type ProdutoFornecedor } from '@prisma/client';
import { z } from 'zod';
import {
  decimalToNumber,
  normalizeEan,
  normalizeOptionalString,
} from '../lib/documento';
import { AppError } from '../lib/errors';
import { prisma } from '../lib/prisma';
import { authenticate, requireRole } from '../plugins/auth';
import { importarProdutosErpTxt } from '../services/importador-erp-txt.service';

const idParamsSchema = z.object({
  id: z.string().uuid('ID de produto inválido'),
});

const produtoFornecedorParamsSchema = z.object({
  produtoId: z.string().uuid('ID de produto inválido'),
});

const vinculoParamsSchema = z.object({
  produtoId: z.string().uuid('ID de produto inválido'),
  vinculoId: z.string().uuid('ID de vínculo inválido'),
});

const listProdutosQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
  q: z.string().trim().optional(),
  semCodigoErp: z.enum(['true', 'false']).optional(),
  ativo: z.enum(['true', 'false', 'all']).default('true'),
});

const produtoBodySchema = z.object({
  codigoErp: z.string().max(60).nullable().optional(),
  codigoFabricante: z.string().max(80).nullable().optional(),
  ean: z.string().max(40).nullable().optional(),
  marca: z.string().max(80).nullable().optional(),
  descricao: z
    .string()
    .trim()
    .min(2, 'Descrição deve ter ao menos 2 caracteres')
    .max(255, 'Descrição muito longa'),
  aplicacao: z.string().max(255).nullable().optional(),
  unidade: z
    .string()
    .trim()
    .max(10, 'Unidade deve ter no máximo 10 caracteres')
    .optional()
    .transform((val) => (val && val.length > 0 ? val.toUpperCase() : 'UN')),
  ativo: z.boolean().optional(),
});

const statusBodySchema = z.object({
  ativo: z.boolean(),
});

function optionalIsoDateSchema(fieldName: string) {
  return z
    .string()
    .trim()
    .nullable()
    .optional()
    .transform((val, ctx) => {
      if (!val) return null;
      const parsed = new Date(val);
      if (Number.isNaN(parsed.getTime())) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `${fieldName} inválida`,
        });
        return z.NEVER;
      }
      return parsed;
    });
}

const createVinculoBodySchema = z.object({
  fornecedorId: z.string().uuid('Fornecedor inválido'),
  codigoFornecedor: z
    .string()
    .trim()
    .min(1, 'Código no fornecedor é obrigatório')
    .max(100, 'Código no fornecedor muito longo'),
  fatorConversao: z.coerce
    .number()
    .positive('Fator de conversão deve ser maior que zero')
    .default(1),
  dataUltimaCompra: optionalIsoDateSchema('Data da última compra'),
  dataUltimaEntrada: optionalIsoDateSchema('Data da última entrada'),
  ultimoValorCompra: z
    .union([z.coerce.number().nonnegative('Valor de compra não pode ser negativo'), z.null()])
    .optional()
    .transform((val) => (val === undefined ? null : val)),
});

const updateVinculoBodySchema = z.object({
  codigoFornecedor: z
    .string()
    .trim()
    .min(1, 'Código no fornecedor é obrigatório')
    .max(100, 'Código no fornecedor muito longo'),
  fatorConversao: z.coerce
    .number()
    .positive('Fator de conversão deve ser maior que zero'),
});

interface FornecedorResumo {
  id: string;
  razaoSocial: string;
  nomeFantasia: string | null;
  documento: string;
}

type ProdutoWithCount = Produto & {
  _count?: {
    fornecedores: number;
  };
};

type ProdutoFornecedorWithPessoa = ProdutoFornecedor & {
  fornecedor: FornecedorResumo;
};

function serializeProduto(produto: ProdutoWithCount) {
  return {
    id: produto.id,
    codigoErp: produto.codigoErp,
    codigoFabricante: produto.codigoFabricante,
    ean: produto.ean,
    marca: produto.marca,
    descricao: produto.descricao,
    aplicacao: produto.aplicacao,
    unidade: produto.unidade,
    estoqueErp: decimalToNumber(produto.estoqueErp),
    precoVendaErp: decimalToNumber(produto.precoVendaErp),
    custoMedioErp: decimalToNumber(produto.custoMedioErp),
    ativo: produto.ativo,
    createdAt: produto.createdAt,
    updatedAt: produto.updatedAt,
    ...(produto._count ? { _count: produto._count } : {}),
  };
}

function serializeVinculo(vinculo: ProdutoFornecedorWithPessoa) {
  return {
    id: vinculo.id,
    produtoId: vinculo.produtoId,
    fornecedorId: vinculo.fornecedorId,
    codigoFornecedor: vinculo.codigoFornecedor,
    fatorConversao: decimalToNumber(vinculo.fatorConversao) ?? 1,
    dataUltimaCompra: vinculo.dataUltimaCompra,
    dataUltimaEntrada: vinculo.dataUltimaEntrada,
    ultimoValorCompra: decimalToNumber(vinculo.ultimoValorCompra),
    createdAt: vinculo.createdAt,
    updatedAt: vinculo.updatedAt,
    fornecedor: vinculo.fornecedor,
  };
}

const fornecedorResumoSelect = {
  id: true,
  razaoSocial: true,
  nomeFantasia: true,
  documento: true,
} satisfies Prisma.PessoaSelect;

async function ensureVinculoNotConflicting(params: {
  fornecedorId: string;
  codigoFornecedor: string;
  produtoId: string;
  ignoreVinculoId?: string;
}): Promise<void> {
  const existing = await prisma.produtoFornecedor.findFirst({
    where: {
      fornecedorId: params.fornecedorId,
      codigoFornecedor: params.codigoFornecedor,
      ...(params.ignoreVinculoId ? { NOT: { id: params.ignoreVinculoId } } : {}),
    },
    select: {
      produtoId: true,
      produto: {
        select: {
          codigoErp: true,
          descricao: true,
        },
      },
      fornecedor: {
        select: {
          razaoSocial: true,
          nomeFantasia: true,
        },
      },
    },
  });

  if (!existing) return;

  const nomeFornecedor =
    existing.fornecedor.nomeFantasia || existing.fornecedor.razaoSocial;

  if (existing.produtoId === params.produtoId) {
    throw new AppError(
      409,
      `O código "${params.codigoFornecedor}" já está vinculado a este produto para o fornecedor ${nomeFornecedor}.`,
      'VINCULO_DUPLICADO',
    );
  }

  const labelProduto = existing.produto.codigoErp
    ? `[${existing.produto.codigoErp}] ${existing.produto.descricao}`
    : existing.produto.descricao;

  throw new AppError(
    409,
    `O código "${params.codigoFornecedor}" do fornecedor ${nomeFornecedor} já está vinculado ao produto: ${labelProduto}.`,
    'CODIGO_FORNECEDOR_EM_USO',
  );
}

export async function produtosRoutes(app: FastifyInstance): Promise<void> {
  app.get('/api/produtos', { preHandler: [authenticate] }, async (request) => {
    const { page, pageSize, q, semCodigoErp, ativo } = listProdutosQuerySchema.parse(
      request.query,
    );

    const where: Prisma.ProdutoWhereInput = {};

    if (ativo === 'true') {
      where.ativo = true;
    } else if (ativo === 'false') {
      where.ativo = false;
    }

    if (semCodigoErp === 'true') {
      where.codigoErp = null;
    }

    if (q && q.length > 0) {
      where.OR = [
        { codigoErp: { contains: q, mode: 'insensitive' } },
        { codigoFabricante: { contains: q, mode: 'insensitive' } },
        { ean: { contains: q, mode: 'insensitive' } },
        { marca: { contains: q, mode: 'insensitive' } },
        { descricao: { contains: q, mode: 'insensitive' } },
        { aplicacao: { contains: q, mode: 'insensitive' } },
        {
          fornecedores: {
            some: {
              codigoFornecedor: { contains: q, mode: 'insensitive' },
            },
          },
        },
      ];
    }

    const skip = (page - 1) * pageSize;

    const [total, items] = await prisma.$transaction([
      prisma.produto.count({ where }),
      prisma.produto.findMany({
        where,
        include: {
          _count: {
            select: { fornecedores: true },
          },
        },
        orderBy: [{ ativo: 'desc' }, { descricao: 'asc' }, { codigoErp: 'asc' }],
        skip,
        take: pageSize,
      }),
    ]);

    return {
      items: items.map(serializeProduto),
      pagination: {
        page,
        pageSize,
        total,
        totalPages: Math.max(1, Math.ceil(total / pageSize)),
      },
    };
  });

  app.post(
    '/api/produtos/importar-erp-txt',
    { preHandler: [authenticate, requireRole('ADMIN')] },
    async (request) => {
      const file = await request.file();
      if (!file) {
        throw new AppError(
          400,
          'Envie o arquivo TXT no campo multipart "file".',
          'FILE_REQUIRED',
        );
      }

      const buffer = await file.toBuffer();
      if (buffer.length === 0) {
        throw new AppError(400, 'O arquivo enviado está vazio.', 'EMPTY_FILE');
      }

      const resumo = await importarProdutosErpTxt(buffer);
      return resumo;
    },
  );

  app.get('/api/produtos/:id', { preHandler: [authenticate] }, async (request) => {
    const { id } = idParamsSchema.parse(request.params);

    const produto = await prisma.produto.findUnique({
      where: { id },
      include: {
        fornecedores: {
          include: {
            fornecedor: {
              select: fornecedorResumoSelect,
            },
          },
          orderBy: [
            { dataUltimaCompra: { sort: 'desc', nulls: 'last' } },
            { fornecedor: { razaoSocial: 'asc' } },
          ],
        },
      },
    });

    if (!produto) {
      throw new AppError(404, 'Produto não encontrado', 'NOT_FOUND');
    }

    const { fornecedores, ...produtoData } = produto;

    return {
      produto: {
        ...serializeProduto(produtoData),
        fornecedores: fornecedores.map(serializeVinculo),
      },
    };
  });

  app.post('/api/produtos', { preHandler: [authenticate] }, async (request, reply) => {
    const body = produtoBodySchema.parse(request.body);
    const codigoErp = normalizeOptionalString(body.codigoErp);

    if (codigoErp) {
      const existing = await prisma.produto.findUnique({
        where: { codigoErp },
        select: { id: true },
      });
      if (existing) {
        throw new AppError(
          409,
          'Já existe um produto cadastrado com este Código ERP',
          'CODIGO_ERP_DUPLICADO',
        );
      }
    }

    const produto = await prisma.produto.create({
      data: {
        codigoErp,
        codigoFabricante: normalizeOptionalString(body.codigoFabricante),
        ean: normalizeEan(body.ean),
        marca: normalizeOptionalString(body.marca),
        descricao: body.descricao,
        aplicacao: normalizeOptionalString(body.aplicacao),
        unidade: body.unidade,
        ativo: body.ativo ?? true,
      },
      include: {
        _count: { select: { fornecedores: true } },
      },
    });

    return reply.status(201).send({ produto: serializeProduto(produto) });
  });

  app.put('/api/produtos/:id', { preHandler: [authenticate] }, async (request) => {
    const { id } = idParamsSchema.parse(request.params);
    const body = produtoBodySchema.parse(request.body);
    const codigoErp = normalizeOptionalString(body.codigoErp);

    const current = await prisma.produto.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!current) {
      throw new AppError(404, 'Produto não encontrado', 'NOT_FOUND');
    }

    if (codigoErp) {
      const conflict = await prisma.produto.findFirst({
        where: {
          codigoErp,
          NOT: { id },
        },
        select: { id: true },
      });

      if (conflict) {
        throw new AppError(
          409,
          'Já existe outro produto cadastrado com este Código ERP',
          'CODIGO_ERP_DUPLICADO',
        );
      }
    }

    const produto = await prisma.produto.update({
      where: { id },
      data: {
        codigoErp,
        codigoFabricante: normalizeOptionalString(body.codigoFabricante),
        ean: normalizeEan(body.ean),
        marca: normalizeOptionalString(body.marca),
        descricao: body.descricao,
        aplicacao: normalizeOptionalString(body.aplicacao),
        unidade: body.unidade,
        ...(body.ativo !== undefined ? { ativo: body.ativo } : {}),
      },
      include: {
        _count: { select: { fornecedores: true } },
      },
    });

    return { produto: serializeProduto(produto) };
  });

  app.patch('/api/produtos/:id/status', { preHandler: [authenticate] }, async (request) => {
    const { id } = idParamsSchema.parse(request.params);
    const { ativo } = statusBodySchema.parse(request.body);

    const existing = await prisma.produto.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!existing) {
      throw new AppError(404, 'Produto não encontrado', 'NOT_FOUND');
    }

    const produto = await prisma.produto.update({
      where: { id },
      data: { ativo },
      include: {
        _count: { select: { fornecedores: true } },
      },
    });

    return { produto: serializeProduto(produto) };
  });

  app.get(
    '/api/produtos/:produtoId/fornecedores',
    { preHandler: [authenticate] },
    async (request) => {
      const { produtoId } = produtoFornecedorParamsSchema.parse(request.params);

      const produto = await prisma.produto.findUnique({
        where: { id: produtoId },
        select: { id: true },
      });

      if (!produto) {
        throw new AppError(404, 'Produto não encontrado', 'NOT_FOUND');
      }

      const vinculos = await prisma.produtoFornecedor.findMany({
        where: { produtoId },
        include: {
          fornecedor: {
            select: fornecedorResumoSelect,
          },
        },
        orderBy: [
          { dataUltimaCompra: { sort: 'desc', nulls: 'last' } },
          { fornecedor: { razaoSocial: 'asc' } },
        ],
      });

      return { items: vinculos.map(serializeVinculo) };
    },
  );

  app.post(
    '/api/produtos/:produtoId/fornecedores',
    { preHandler: [authenticate] },
    async (request, reply) => {
      const { produtoId } = produtoFornecedorParamsSchema.parse(request.params);
      const body = createVinculoBodySchema.parse(request.body);

      const [produto, fornecedor] = await Promise.all([
        prisma.produto.findUnique({ where: { id: produtoId }, select: { id: true } }),
        prisma.pessoa.findUnique({
          where: { id: body.fornecedorId },
          select: { id: true, papel: true },
        }),
      ]);

      if (!produto) {
        throw new AppError(404, 'Produto não encontrado', 'NOT_FOUND');
      }

      if (!fornecedor) {
        throw new AppError(404, 'Fornecedor não encontrado', 'FORNECEDOR_NOT_FOUND');
      }

      if (fornecedor.papel === PapelPessoa.CLIENTE) {
        throw new AppError(
          400,
          'A pessoa selecionada está cadastrada apenas como Cliente e não pode ser vinculada como Fornecedor.',
          'PAPEL_INVALIDO',
        );
      }

      await ensureVinculoNotConflicting({
        fornecedorId: body.fornecedorId,
        codigoFornecedor: body.codigoFornecedor,
        produtoId,
      });

      const vinculo = await prisma.produtoFornecedor.create({
        data: {
          produtoId,
          fornecedorId: body.fornecedorId,
          codigoFornecedor: body.codigoFornecedor,
          fatorConversao: body.fatorConversao,
          dataUltimaCompra: body.dataUltimaCompra,
          dataUltimaEntrada: body.dataUltimaEntrada,
          ultimoValorCompra: body.ultimoValorCompra,
        },
        include: {
          fornecedor: {
            select: fornecedorResumoSelect,
          },
        },
      });

      return reply.status(201).send({ vinculo: serializeVinculo(vinculo) });
    },
  );

  app.put(
    '/api/produtos/:produtoId/fornecedores/:vinculoId',
    { preHandler: [authenticate] },
    async (request) => {
      const { produtoId, vinculoId } = vinculoParamsSchema.parse(request.params);
      const body = updateVinculoBodySchema.parse(request.body);

      const existing = await prisma.produtoFornecedor.findFirst({
        where: { id: vinculoId, produtoId },
        select: { id: true, fornecedorId: true },
      });

      if (!existing) {
        throw new AppError(404, 'Vínculo produto-fornecedor não encontrado', 'NOT_FOUND');
      }

      await ensureVinculoNotConflicting({
        fornecedorId: existing.fornecedorId,
        codigoFornecedor: body.codigoFornecedor,
        produtoId,
        ignoreVinculoId: vinculoId,
      });

      const vinculo = await prisma.produtoFornecedor.update({
        where: { id: vinculoId },
        data: {
          codigoFornecedor: body.codigoFornecedor,
          fatorConversao: body.fatorConversao,
        },
        include: {
          fornecedor: {
            select: fornecedorResumoSelect,
          },
        },
      });

      return { vinculo: serializeVinculo(vinculo) };
    },
  );

  app.delete(
    '/api/produtos/:produtoId/fornecedores/:vinculoId',
    { preHandler: [authenticate] },
    async (request) => {
      const { produtoId, vinculoId } = vinculoParamsSchema.parse(request.params);

      const existing = await prisma.produtoFornecedor.findFirst({
        where: { id: vinculoId, produtoId },
        select: { id: true },
      });

      if (!existing) {
        throw new AppError(404, 'Vínculo produto-fornecedor não encontrado', 'NOT_FOUND');
      }

      await prisma.produtoFornecedor.delete({ where: { id: vinculoId } });

      return { ok: true };
    },
  );
}
