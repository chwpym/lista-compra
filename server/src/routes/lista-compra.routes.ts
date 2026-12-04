import type { FastifyInstance } from 'fastify';
import { Prisma, StatusListaCompra } from '@prisma/client';
import { z } from 'zod';
import { decimalToNumber, normalizeOptionalString } from '../lib/documento';
import {
  assertEmpresaAtiva,
  resolveEmpresaIdFromRequest,
  resolveOptionalEmpresaIdFromRequest,
} from '../lib/empresa';
import { AppError } from '../lib/errors';
import { prisma } from '../lib/prisma';
import { authenticate } from '../plugins/auth';

const idParamsSchema = z.object({
  id: z.string().uuid('ID de item da lista inválido'),
});

const listListaQuerySchema = z.object({
  empresaId: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(30),
  status: z
    .enum(['A_COMPRAR', 'EM_PEDIDO', 'CONCLUIDO', 'CANCELADO', 'TODOS'])
    .default('A_COMPRAR'),
  urgente: z.enum(['true', 'false']).optional(),
  q: z.string().trim().optional(),
});

const resumoQuerySchema = z.object({
  empresaId: z.string().optional(),
});

const createListaItemBodySchema = z.object({
  empresaId: z.string().optional(),
  produtoId: z.string().uuid('ID de produto inválido').nullable().optional(),
  codigoLivre: z.string().max(80).nullable().optional(),
  marcaLivre: z.string().max(80).nullable().optional(),
  descricaoLivre: z.string().max(255).nullable().optional(),
  aplicacaoLivre: z.string().max(255).nullable().optional(),
  quantidade: z.coerce
    .number()
    .positive('Quantidade deve ser maior que zero')
    .max(999999, 'Quantidade muito alta')
    .default(1),
  urgente: z.boolean().default(false),
  observacao: z.string().max(500).nullable().optional(),
  cadastrarProduto: z.boolean().default(false),
});

const updateListaItemBodySchema = z.object({
  empresaId: z.string().optional(),
  codigoLivre: z.string().max(80).nullable().optional(),
  marcaLivre: z.string().max(80).nullable().optional(),
  descricaoLivre: z.string().max(255).nullable().optional(),
  aplicacaoLivre: z.string().max(255).nullable().optional(),
  quantidade: z.coerce
    .number()
    .positive('Quantidade deve ser maior que zero')
    .max(999999, 'Quantidade muito alta')
    .optional(),
  urgente: z.boolean().optional(),
  observacao: z.string().max(500).nullable().optional(),
});

const cancelarBodySchema = z
  .object({
    empresaId: z.string().optional(),
  })
  .optional();

const listaCompraInclude = {
  produto: {
    include: {
      _count: {
        select: { fornecedores: true },
      },
    },
  },
  criadoPor: {
    select: {
      id: true,
      nome: true,
    },
  },
  pedidoItem: {
    select: {
      id: true,
      pedidoId: true,
      quantidadePedida: true,
      quantidadeRecebida: true,
      valorUnitario: true,
      status: true,
      pedido: {
        select: {
          id: true,
          numero: true,
          status: true,
          fornecedor: {
            select: {
              id: true,
              razaoSocial: true,
              nomeFantasia: true,
            },
          },
        },
      },
    },
  },
  origemPedidoItem: {
    select: {
      id: true,
      pedidoId: true,
      pedido: {
        select: {
          id: true,
          numero: true,
        },
      },
    },
  },
} satisfies Prisma.ListaCompraItemInclude;

type ListaCompraItemDetailed = Prisma.ListaCompraItemGetPayload<{
  include: typeof listaCompraInclude;
}>;

function serializeListaItem(item: ListaCompraItemDetailed) {
  return {
    id: item.id,
    empresaId: item.empresaId,
    produtoId: item.produtoId,
    codigoLivre: item.codigoLivre,
    marcaLivre: item.marcaLivre,
    descricaoLivre: item.descricaoLivre,
    aplicacaoLivre: item.aplicacaoLivre,
    quantidade: decimalToNumber(item.quantidade) ?? 1,
    urgente: item.urgente,
    observacao: item.observacao,
    status: item.status,
    criadoPorId: item.criadoPorId,
    pedidoItemId: item.pedidoItemId,
    origemPedidoItemId: item.origemPedidoItemId,
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
    criadoPor: item.criadoPor,
    produto: item.produto
      ? {
          id: item.produto.id,
          codigoErp: item.produto.codigoErp,
          codigoFabricante: item.produto.codigoFabricante,
          ean: item.produto.ean,
          marca: item.produto.marca,
          descricao: item.produto.descricao,
          aplicacao: item.produto.aplicacao,
          unidade: item.produto.unidade,
          estoqueErp: decimalToNumber(item.produto.estoqueErp),
          precoVendaErp: decimalToNumber(item.produto.precoVendaErp),
          custoMedioErp: decimalToNumber(item.produto.custoMedioErp),
          ativo: item.produto.ativo,
          _count: item.produto._count,
        }
      : null,
    pedidoItem: item.pedidoItem
      ? {
          id: item.pedidoItem.id,
          pedidoId: item.pedidoItem.pedidoId,
          quantidadePedida: decimalToNumber(item.pedidoItem.quantidadePedida) ?? 0,
          quantidadeRecebida: decimalToNumber(item.pedidoItem.quantidadeRecebida) ?? 0,
          valorUnitario: decimalToNumber(item.pedidoItem.valorUnitario),
          status: item.pedidoItem.status,
          pedido: item.pedidoItem.pedido,
        }
      : null,
    origemPedidoItem: item.origemPedidoItem,
  };
}

export async function listaCompraRoutes(app: FastifyInstance): Promise<void> {
  app.get('/api/lista-compra', { preHandler: [authenticate] }, async (request) => {
    const query = listListaQuerySchema.parse(request.query);
    const empresaId = resolveEmpresaIdFromRequest(request, query.empresaId);
    await assertEmpresaAtiva(empresaId);

    const where: Prisma.ListaCompraItemWhereInput = {
      empresaId,
    };

    if (query.status !== 'TODOS') {
      where.status = query.status as StatusListaCompra;
    }

    if (query.urgente === 'true') {
      where.urgente = true;
    } else if (query.urgente === 'false') {
      where.urgente = false;
    }

    if (query.q && query.q.length > 0) {
      const q = query.q;
      where.OR = [
        { descricaoLivre: { contains: q, mode: 'insensitive' } },
        { codigoLivre: { contains: q, mode: 'insensitive' } },
        { marcaLivre: { contains: q, mode: 'insensitive' } },
        { aplicacaoLivre: { contains: q, mode: 'insensitive' } },
        { observacao: { contains: q, mode: 'insensitive' } },
        {
          produto: {
            OR: [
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
            ],
          },
        },
      ];
    }

    const skip = (query.page - 1) * query.pageSize;

    const [total, items] = await prisma.$transaction([
      prisma.listaCompraItem.count({ where }),
      prisma.listaCompraItem.findMany({
        where,
        include: listaCompraInclude,
        orderBy: [{ urgente: 'desc' }, { createdAt: 'desc' }],
        skip,
        take: query.pageSize,
      }),
    ]);

    return {
      items: items.map(serializeListaItem),
      pagination: {
        page: query.page,
        pageSize: query.pageSize,
        total,
        totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
      },
    };
  });

  app.get('/api/lista-compra/resumo', { preHandler: [authenticate] }, async (request) => {
    const query = resumoQuerySchema.parse(request.query);
    const empresaId = resolveEmpresaIdFromRequest(request, query.empresaId);
    await assertEmpresaAtiva(empresaId);

    const [aComprar, urgentes, emPedido, concluidos, cancelados, todos] =
      await prisma.$transaction([
        prisma.listaCompraItem.count({
          where: { empresaId, status: StatusListaCompra.A_COMPRAR },
        }),
        prisma.listaCompraItem.count({
          where: {
            empresaId,
            status: StatusListaCompra.A_COMPRAR,
            urgente: true,
          },
        }),
        prisma.listaCompraItem.count({
          where: { empresaId, status: StatusListaCompra.EM_PEDIDO },
        }),
        prisma.listaCompraItem.count({
          where: { empresaId, status: StatusListaCompra.CONCLUIDO },
        }),
        prisma.listaCompraItem.count({
          where: { empresaId, status: StatusListaCompra.CANCELADO },
        }),
        prisma.listaCompraItem.count({
          where: { empresaId },
        }),
      ]);

    return {
      aComprar,
      urgentes,
      emPedido,
      concluidos,
      cancelados,
      todos,
    };
  });

  app.post('/api/lista-compra', { preHandler: [authenticate] }, async (request, reply) => {
    if (!request.authUser) {
      throw new AppError(401, 'Não autenticado', 'UNAUTHORIZED');
    }

    const body = createListaItemBodySchema.parse(request.body);
    const empresaId = resolveEmpresaIdFromRequest(request, body.empresaId);
    await assertEmpresaAtiva(empresaId);

    const produtoId = body.produtoId ?? null;
    const codigoLivre = normalizeOptionalString(body.codigoLivre);
    const marcaLivre = normalizeOptionalString(body.marcaLivre);
    const descricaoLivre = normalizeOptionalString(body.descricaoLivre);
    const aplicacaoLivre = normalizeOptionalString(body.aplicacaoLivre);
    const observacao = normalizeOptionalString(body.observacao);

    if (produtoId) {
      const produto = await prisma.produto.findUnique({
        where: { id: produtoId },
        select: { id: true, ativo: true },
      });

      if (!produto) {
        throw new AppError(404, 'Produto não encontrado.', 'PRODUTO_NOT_FOUND');
      }

      const created = await prisma.listaCompraItem.create({
        data: {
          empresaId,
          produtoId: produto.id,
          quantidade: body.quantidade,
          urgente: body.urgente,
          observacao,
          status: StatusListaCompra.A_COMPRAR,
          criadoPorId: request.authUser.id,
        },
        include: listaCompraInclude,
      });

      return reply.status(201).send({ item: serializeListaItem(created) });
    }

    if (!descricaoLivre && !codigoLivre) {
      throw new AppError(
        400,
        'Informe ao menos a descrição ou o código da peça avulsa.',
        'ITEM_AVULSO_INCOMPLETO',
      );
    }

    const created = await prisma.$transaction(async (tx) => {
      let novoProdutoId: string | null = null;

      if (body.cadastrarProduto) {
        const novoProduto = await tx.produto.create({
          data: {
            codigoErp: null,
            codigoFabricante: codigoLivre,
            marca: marcaLivre,
            descricao: descricaoLivre ?? codigoLivre!,
            aplicacao: aplicacaoLivre,
            unidade: 'UN',
            ativo: true,
          },
          select: { id: true },
        });
        novoProdutoId = novoProduto.id;
      }

      return tx.listaCompraItem.create({
        data: {
          empresaId,
          produtoId: novoProdutoId,
          codigoLivre: novoProdutoId ? null : codigoLivre,
          marcaLivre: novoProdutoId ? null : marcaLivre,
          descricaoLivre: novoProdutoId ? null : descricaoLivre,
          aplicacaoLivre: novoProdutoId ? null : aplicacaoLivre,
          quantidade: body.quantidade,
          urgente: body.urgente,
          observacao,
          status: StatusListaCompra.A_COMPRAR,
          criadoPorId: request.authUser!.id,
        },
        include: listaCompraInclude,
      });
    });

    return reply.status(201).send({ item: serializeListaItem(created) });
  });

  app.put('/api/lista-compra/:id', { preHandler: [authenticate] }, async (request) => {
    const { id } = idParamsSchema.parse(request.params);
    const body = updateListaItemBodySchema.parse(request.body);
    const empresaId = resolveOptionalEmpresaIdFromRequest(request, body.empresaId);

    const existing = await prisma.listaCompraItem.findFirst({
      where: {
        id,
        ...(empresaId ? { empresaId } : {}),
      },
    });

    if (!existing) {
      throw new AppError(404, 'Item da lista não encontrado.', 'NOT_FOUND');
    }

    if (existing.status !== StatusListaCompra.A_COMPRAR) {
      throw new AppError(
        409,
        'Somente itens com status A_COMPRAR podem ser editados.',
        'LISTA_ITEM_NAO_EDITAVEL',
      );
    }

    const data: Prisma.ListaCompraItemUpdateInput = {};

    if (body.quantidade !== undefined) {
      data.quantidade = body.quantidade;
    }
    if (body.urgente !== undefined) {
      data.urgente = body.urgente;
    }
    if (body.observacao !== undefined) {
      data.observacao = normalizeOptionalString(body.observacao);
    }

    if (existing.produtoId === null) {
      const nextCodigo =
        body.codigoLivre !== undefined
          ? normalizeOptionalString(body.codigoLivre)
          : existing.codigoLivre;
      const nextDescricao =
        body.descricaoLivre !== undefined
          ? normalizeOptionalString(body.descricaoLivre)
          : existing.descricaoLivre;

      if (!nextCodigo && !nextDescricao) {
        throw new AppError(
          400,
          'Item avulso deve manter ao menos a descrição ou o código preenchido.',
          'ITEM_AVULSO_INCOMPLETO',
        );
      }

      if (body.codigoLivre !== undefined) data.codigoLivre = nextCodigo;
      if (body.marcaLivre !== undefined) {
        data.marcaLivre = normalizeOptionalString(body.marcaLivre);
      }
      if (body.descricaoLivre !== undefined) data.descricaoLivre = nextDescricao;
      if (body.aplicacaoLivre !== undefined) {
        data.aplicacaoLivre = normalizeOptionalString(body.aplicacaoLivre);
      }
    }

    const updated = await prisma.listaCompraItem.update({
      where: { id: existing.id },
      data,
      include: listaCompraInclude,
    });

    return { item: serializeListaItem(updated) };
  });

  app.patch(
    '/api/lista-compra/:id/cancelar',
    { preHandler: [authenticate] },
    async (request) => {
      const { id } = idParamsSchema.parse(request.params);
      const body = cancelarBodySchema.parse(request.body);
      const empresaId = resolveOptionalEmpresaIdFromRequest(request, body?.empresaId);

      const existing = await prisma.listaCompraItem.findFirst({
        where: {
          id,
          ...(empresaId ? { empresaId } : {}),
        },
        select: { id: true, status: true },
      });

      if (!existing) {
        throw new AppError(404, 'Item da lista não encontrado.', 'NOT_FOUND');
      }

      if (existing.status === StatusListaCompra.EM_PEDIDO) {
        throw new AppError(
          409,
          'Não é possível cancelar um item que já está vinculado a um pedido. Cancele ou edite o pedido correspondente.',
          'LISTA_ITEM_EM_PEDIDO',
        );
      }

      if (existing.status !== StatusListaCompra.A_COMPRAR) {
        throw new AppError(
          409,
          'Somente itens com status A_COMPRAR podem ser cancelados.',
          'LISTA_ITEM_STATUS_INVALIDO',
        );
      }

      const updated = await prisma.listaCompraItem.update({
        where: { id: existing.id },
        data: { status: StatusListaCompra.CANCELADO },
        include: listaCompraInclude,
      });

      return { item: serializeListaItem(updated) };
    },
  );
}
