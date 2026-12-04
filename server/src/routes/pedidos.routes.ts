import type { FastifyInstance } from 'fastify';
import {
  PapelPessoa,
  Prisma,
  StatusListaCompra,
  StatusPedido,
  StatusPedidoItem,
} from '@prisma/client';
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
import {
  assertPedidoPermiteEditarItens,
  buildDescricaoSnapshot,
  calcularResumoPedido,
  executarCancelamentoPedidoTx,
  executarGeracaoPedidoTx,
  type GerarPedidoListaItemInput,
} from '../services/pedidos.service';

const idParamsSchema = z.object({
  id: z.string().uuid('ID de pedido inválido'),
});

const itemParamsSchema = z.object({
  id: z.string().uuid('ID de pedido inválido'),
  itemId: z.string().uuid('ID de item do pedido inválido'),
});

const listPedidosQuerySchema = z.object({
  empresaId: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  status: z
    .enum(['ABERTO', 'PARCIAL', 'CONCLUIDO', 'CANCELADO', 'TODOS'])
    .default('TODOS'),
  fornecedorId: z.string().uuid('Fornecedor inválido').optional(),
  q: z.string().trim().optional(),
});

const getPedidoQuerySchema = z.object({
  empresaId: z.string().optional(),
});

const sugestoesFornecedorQuerySchema = z.object({
  fornecedorId: z.string().uuid('Fornecedor inválido'),
  produtoIds: z.string().trim().optional(),
});

const itemListaInputSchema = z.object({
  listaItemId: z.string().uuid('ID de item da lista inválido'),
  quantidadePedida: z.coerce
    .number()
    .positive('Quantidade pedida deve ser maior que zero')
    .max(999999, 'Quantidade muito alta')
    .optional(),
  valorUnitario: z
    .union([z.coerce.number().nonnegative('Valor unitário não pode ser negativo'), z.null()])
    .optional(),
});

const itemExtraInputSchema = z.object({
  produtoId: z.string().uuid('ID de produto inválido').nullable().optional(),
  codigo: z.string().max(80).nullable().optional(),
  marca: z.string().max(80).nullable().optional(),
  descricao: z.string().max(255).nullable().optional(),
  quantidadePedida: z.coerce
    .number()
    .positive('Quantidade pedida deve ser maior que zero')
    .max(999999, 'Quantidade muito alta'),
  valorUnitario: z
    .union([z.coerce.number().nonnegative('Valor unitário não pode ser negativo'), z.null()])
    .optional(),
});

const createPedidoBodySchema = z.object({
  empresaId: z.string().optional(),
  fornecedorId: z.string().uuid('Fornecedor inválido'),
  observacao: z.string().max(500).nullable().optional(),
  listaItemIds: z.array(z.string().uuid('ID de item da lista inválido')).default([]),
  itensLista: z.array(itemListaInputSchema).default([]),
  itensExtras: z.array(itemExtraInputSchema).default([]),
});

const cancelarPedidoBodySchema = z
  .object({
    empresaId: z.string().optional(),
    devolverItensParaLista: z.boolean().default(true),
  })
  .default({ devolverItensParaLista: true });

const patchPedidoStatusBodySchema = z.object({
  status: z.literal(StatusPedido.CANCELADO, {
    errorMap: () => ({ message: 'Transição manual permitida apenas para CANCELADO nesta etapa.' }),
  }),
  empresaId: z.string().optional(),
  devolverItensParaLista: z.boolean().default(true),
});

const addPedidoItemBodySchema = z.object({
  empresaId: z.string().optional(),
  listaItemId: z.string().uuid('ID de item da lista inválido').optional(),
  produtoId: z.string().uuid('ID de produto inválido').nullable().optional(),
  codigo: z.string().max(80).nullable().optional(),
  marca: z.string().max(80).nullable().optional(),
  descricao: z.string().max(255).nullable().optional(),
  quantidadePedida: z.coerce
    .number()
    .positive('Quantidade pedida deve ser maior que zero')
    .max(999999, 'Quantidade muito alta')
    .optional(),
  valorUnitario: z
    .union([z.coerce.number().nonnegative('Valor unitário não pode ser negativo'), z.null()])
    .optional(),
});

const fornecedorSelect = {
  id: true,
  tipo: true,
  papel: true,
  documento: true,
  razaoSocial: true,
  nomeFantasia: true,
  telefone: true,
  email: true,
} satisfies Prisma.PessoaSelect;

const pedidoDetailInclude = {
  empresa: {
    select: {
      id: true,
      codigoErp: true,
      razaoSocial: true,
    },
  },
  fornecedor: {
    select: fornecedorSelect,
  },
  criadoPor: {
    select: {
      id: true,
      nome: true,
    },
  },
  itens: {
    include: {
      produto: {
        select: {
          id: true,
          codigoErp: true,
          codigoFabricante: true,
          ean: true,
          marca: true,
          descricao: true,
          aplicacao: true,
          unidade: true,
        },
      },
      listaCompraItens: {
        select: {
          id: true,
          urgente: true,
          observacao: true,
          createdAt: true,
          criadoPor: {
            select: {
              id: true,
              nome: true,
            },
          },
        },
      },
    },
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
  },
  xmlImportacoes: {
    select: {
      id: true,
      numeroNf: true,
      serie: true,
      chaveAcesso: true,
      dataEmissao: true,
      valorTotal: true,
      status: true,
      conferidoEm: true,
    },
    orderBy: { createdAt: 'desc' },
  },
} satisfies Prisma.PedidoInclude;

async function loadSerializedPedidoDetail(pedidoId: string, empresaId?: string) {
  const pedido = await prisma.pedido.findFirst({
    where: {
      id: pedidoId,
      ...(empresaId ? { empresaId } : {}),
    },
    include: pedidoDetailInclude,
  });

  if (!pedido) {
    throw new AppError(404, 'Pedido não encontrado.', 'NOT_FOUND');
  }

  const produtoIds = Array.from(
    new Set(
      pedido.itens
        .map((item) => item.produtoId)
        .filter((id): id is string => Boolean(id)),
    ),
  );

  const vinculosMap = new Map<
    string,
    { codigoFornecedor: string; ultimoValorCompra: number | null; fatorConversao: number }
  >();

  if (produtoIds.length > 0) {
    const vinculos = await prisma.produtoFornecedor.findMany({
      where: {
        fornecedorId: pedido.fornecedorId,
        produtoId: { in: produtoIds },
      },
      select: {
        produtoId: true,
        codigoFornecedor: true,
        ultimoValorCompra: true,
        fatorConversao: true,
      },
    });

    for (const v of vinculos) {
      vinculosMap.set(v.produtoId, {
        codigoFornecedor: v.codigoFornecedor,
        ultimoValorCompra: decimalToNumber(v.ultimoValorCompra),
        fatorConversao: decimalToNumber(v.fatorConversao) ?? 1,
      });
    }
  }

  const itensSerializados = pedido.itens.map((item) => {
    const pedida = decimalToNumber(item.quantidadePedida) ?? 0;
    const recebida = decimalToNumber(item.quantidadeRecebida) ?? 0;
    const vinculo = item.produtoId ? vinculosMap.get(item.produtoId) : undefined;

    return {
      id: item.id,
      pedidoId: item.pedidoId,
      produtoId: item.produtoId,
      descricaoSnapshot: item.descricaoSnapshot,
      quantidadePedida: pedida,
      quantidadeRecebida: recebida,
      saldoFaltante: Math.max(0, Number((pedida - recebida).toFixed(4))),
      valorUnitario: decimalToNumber(item.valorUnitario),
      status: item.status,
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
      produto: item.produto,
      vinculoFornecedor: vinculo ?? null,
      listaCompraOrigem: item.listaCompraItens,
    };
  });

  const resumo = calcularResumoPedido(pedido.itens);
  const podeCancelar =
    pedido.status === StatusPedido.ABERTO &&
    itensSerializados.every((item) => item.quantidadeRecebida === 0);

  return {
    id: pedido.id,
    numero: pedido.numero,
    empresaId: pedido.empresaId,
    fornecedorId: pedido.fornecedorId,
    status: pedido.status,
    observacao: pedido.observacao,
    criadoPorId: pedido.criadoPorId,
    createdAt: pedido.createdAt,
    updatedAt: pedido.updatedAt,
    empresa: pedido.empresa,
    fornecedor: pedido.fornecedor,
    criadoPor: pedido.criadoPor,
    itens: itensSerializados,
    xmlImportacoes: pedido.xmlImportacoes.map((xml) => ({
      ...xml,
      valorTotal: decimalToNumber(xml.valorTotal) ?? 0,
    })),
    resumo,
    podeCancelar,
  };
}

export async function pedidosRoutes(app: FastifyInstance): Promise<void> {
  app.get(
    '/api/pedidos/sugestoes-fornecedor',
    { preHandler: [authenticate] },
    async (request) => {
      const { fornecedorId, produtoIds } = sugestoesFornecedorQuerySchema.parse(
        request.query,
      );

      const ids = produtoIds
        ? Array.from(
            new Set(
              produtoIds
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean),
            ),
          )
        : [];

      if (ids.length === 0) {
        return { items: [] };
      }

      const validIds = ids.filter((id) => z.string().uuid().safeParse(id).success);
      if (validIds.length === 0) {
        return { items: [] };
      }

      const vinculos = await prisma.produtoFornecedor.findMany({
        where: {
          fornecedorId,
          produtoId: { in: validIds },
        },
        orderBy: [{ dataUltimaCompra: { sort: 'desc', nulls: 'last' } }],
      });

      return {
        items: vinculos.map((v) => ({
          id: v.id,
          produtoId: v.produtoId,
          fornecedorId: v.fornecedorId,
          codigoFornecedor: v.codigoFornecedor,
          fatorConversao: decimalToNumber(v.fatorConversao) ?? 1,
          dataUltimaCompra: v.dataUltimaCompra,
          dataUltimaEntrada: v.dataUltimaEntrada,
          ultimoValorCompra: decimalToNumber(v.ultimoValorCompra),
        })),
      };
    },
  );

  app.get('/api/pedidos', { preHandler: [authenticate] }, async (request) => {
    const query = listPedidosQuerySchema.parse(request.query);
    const empresaId = resolveEmpresaIdFromRequest(request, query.empresaId);
    await assertEmpresaAtiva(empresaId);

    const where: Prisma.PedidoWhereInput = {
      empresaId,
    };

    if (query.status !== 'TODOS') {
      where.status = query.status as StatusPedido;
    }

    if (query.fornecedorId) {
      where.fornecedorId = query.fornecedorId;
    }

    if (query.q && query.q.length > 0) {
      const q = query.q;
      const numericCandidate = Number(q.replace(/^#/, ''));
      const orConditions: Prisma.PedidoWhereInput[] = [
        { observacao: { contains: q, mode: 'insensitive' } },
        {
          fornecedor: {
            OR: [
              { razaoSocial: { contains: q, mode: 'insensitive' } },
              { nomeFantasia: { contains: q, mode: 'insensitive' } },
              { documento: { contains: q, mode: 'insensitive' } },
            ],
          },
        },
      ];

      if (Number.isInteger(numericCandidate) && numericCandidate > 0) {
        orConditions.push({ numero: numericCandidate });
      }

      where.OR = orConditions;
    }

    const skip = (query.page - 1) * query.pageSize;

    const [total, pedidos] = await prisma.$transaction([
      prisma.pedido.count({ where }),
      prisma.pedido.findMany({
        where,
        include: {
          fornecedor: {
            select: {
              id: true,
              tipo: true,
              documento: true,
              razaoSocial: true,
              nomeFantasia: true,
            },
          },
          criadoPor: {
            select: {
              id: true,
              nome: true,
            },
          },
          itens: {
            select: {
              quantidadePedida: true,
              quantidadeRecebida: true,
              valorUnitario: true,
              status: true,
            },
          },
          _count: {
            select: {
              itens: true,
              xmlImportacoes: true,
            },
          },
        },
        orderBy: [{ createdAt: 'desc' }, { numero: 'desc' }],
        skip,
        take: query.pageSize,
      }),
    ]);

    return {
      items: pedidos.map((pedido) => ({
        id: pedido.id,
        numero: pedido.numero,
        empresaId: pedido.empresaId,
        fornecedorId: pedido.fornecedorId,
        status: pedido.status,
        observacao: pedido.observacao,
        criadoPorId: pedido.criadoPorId,
        createdAt: pedido.createdAt,
        updatedAt: pedido.updatedAt,
        fornecedor: pedido.fornecedor,
        criadoPor: pedido.criadoPor,
        _count: pedido._count,
        resumo: calcularResumoPedido(pedido.itens),
      })),
      pagination: {
        page: query.page,
        pageSize: query.pageSize,
        total,
        totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
      },
    };
  });

  app.get('/api/pedidos/:id', { preHandler: [authenticate] }, async (request) => {
    const { id } = idParamsSchema.parse(request.params);
    const query = getPedidoQuerySchema.parse(request.query);
    const empresaId = resolveOptionalEmpresaIdFromRequest(request, query.empresaId);

    const pedido = await loadSerializedPedidoDetail(id, empresaId);
    return { pedido };
  });

  app.post('/api/pedidos', { preHandler: [authenticate] }, async (request, reply) => {
    if (!request.authUser) {
      throw new AppError(401, 'Não autenticado', 'UNAUTHORIZED');
    }

    const body = createPedidoBodySchema.parse(request.body);
    const empresaId = resolveEmpresaIdFromRequest(request, body.empresaId);
    await assertEmpresaAtiva(empresaId);

    const fornecedor = await prisma.pessoa.findUnique({
      where: { id: body.fornecedorId },
      select: { id: true, ativo: true, papel: true },
    });

    if (!fornecedor || !fornecedor.ativo) {
      throw new AppError(
        404,
        'Fornecedor não encontrado ou inativo.',
        'FORNECEDOR_NOT_FOUND',
      );
    }

    if (fornecedor.papel === PapelPessoa.CLIENTE) {
      throw new AppError(
        400,
        'A pessoa selecionada está cadastrada apenas como Cliente e não pode receber pedidos de compra.',
        'FORNECEDOR_PAPEL_INVALIDO',
      );
    }

    const itensListaMap = new Map<string, GerarPedidoListaItemInput>();
    for (const item of body.itensLista) {
      itensListaMap.set(item.listaItemId, item);
    }
    for (const listaItemId of body.listaItemIds) {
      if (!itensListaMap.has(listaItemId)) {
        itensListaMap.set(listaItemId, { listaItemId });
      }
    }

    const itensLista = Array.from(itensListaMap.values());
    if (itensLista.length === 0 && body.itensExtras.length === 0) {
      throw new AppError(
        400,
        'Selecione ao menos um item da lista ou adicione um item extra para gerar o pedido.',
        'PEDIDO_SEM_ITENS',
      );
    }

    const createdPedidoId = await prisma.$transaction((tx) =>
      executarGeracaoPedidoTx(tx, {
        empresaId,
        fornecedorId: fornecedor.id,
        criadoPorId: request.authUser!.id,
        observacao: body.observacao,
        itensLista,
        itensExtras: body.itensExtras,
      }),
    );

    const pedido = await loadSerializedPedidoDetail(createdPedidoId, empresaId);
    return reply.status(201).send({ pedido });
  });

  async function handleCancelarPedido(
    pedidoId: string,
    empresaId: string | undefined,
    devolverItensParaLista: boolean,
  ) {
    const result = await prisma.$transaction((tx) =>
      executarCancelamentoPedidoTx(tx, {
        pedidoId,
        empresaId,
        devolverItensParaLista,
      }),
    );

    const pedido = await loadSerializedPedidoDetail(result.pedidoId, empresaId);
    return {
      pedido,
      itensDevolvidos: result.itensDevolvidos,
    };
  }

  app.post(
    '/api/pedidos/:id/cancelar',
    { preHandler: [authenticate] },
    async (request) => {
      const { id } = idParamsSchema.parse(request.params);
      const body = cancelarPedidoBodySchema.parse(request.body);
      const empresaId = resolveOptionalEmpresaIdFromRequest(request, body.empresaId);

      return handleCancelarPedido(id, empresaId, body.devolverItensParaLista);
    },
  );

  app.patch(
    '/api/pedidos/:id/status',
    { preHandler: [authenticate] },
    async (request) => {
      const { id } = idParamsSchema.parse(request.params);
      const body = patchPedidoStatusBodySchema.parse(request.body);
      const empresaId = resolveOptionalEmpresaIdFromRequest(request, body.empresaId);

      return handleCancelarPedido(id, empresaId, body.devolverItensParaLista);
    },
  );

  app.post(
    '/api/pedidos/:id/itens',
    { preHandler: [authenticate] },
    async (request, reply) => {
      const { id } = idParamsSchema.parse(request.params);
      const body = addPedidoItemBodySchema.parse(request.body);
      const empresaId = resolveOptionalEmpresaIdFromRequest(request, body.empresaId);

      await prisma.$transaction(async (tx) => {
        const pedido = await tx.pedido.findFirst({
          where: {
            id,
            ...(empresaId ? { empresaId } : {}),
          },
          include: {
            itens: {
              select: { quantidadeRecebida: true },
            },
          },
        });

        if (!pedido) {
          throw new AppError(404, 'Pedido não encontrado.', 'NOT_FOUND');
        }

        assertPedidoPermiteEditarItens(pedido);

        if (body.listaItemId) {
          const listaItem = await tx.listaCompraItem.findUnique({
            where: { id: body.listaItemId },
            include: {
              produto: {
                select: {
                  id: true,
                  codigoErp: true,
                  codigoFabricante: true,
                  marca: true,
                  descricao: true,
                },
              },
            },
          });

          if (!listaItem || listaItem.empresaId !== pedido.empresaId) {
            throw new AppError(
              404,
              'Item da lista não encontrado para esta empresa.',
              'LISTA_ITEM_NAO_ENCONTRADO',
            );
          }

          if (listaItem.status !== StatusListaCompra.A_COMPRAR) {
            throw new AppError(
              409,
              'Item da lista já está em outro pedido ou cancelado.',
              'LISTA_ITEM_CONFLITO',
            );
          }

          const quantidadePedida =
            body.quantidadePedida ?? (decimalToNumber(listaItem.quantidade) ?? 1);

          const pedidoItem = await tx.pedidoItem.create({
            data: {
              pedidoId: pedido.id,
              produtoId: listaItem.produtoId,
              descricaoSnapshot: buildDescricaoSnapshot({
                produto: listaItem.produto,
                marcaLivre: listaItem.marcaLivre,
                descricaoLivre: listaItem.descricaoLivre,
                codigoLivre: listaItem.codigoLivre,
              }),
              quantidadePedida,
              quantidadeRecebida: 0,
              valorUnitario: body.valorUnitario ?? null,
              status: StatusPedidoItem.PENDENTE,
            },
            select: { id: true },
          });

          const updated = await tx.listaCompraItem.updateMany({
            where: {
              id: listaItem.id,
              empresaId: pedido.empresaId,
              status: StatusListaCompra.A_COMPRAR,
            },
            data: {
              status: StatusListaCompra.EM_PEDIDO,
              pedidoItemId: pedidoItem.id,
            },
          });

          if (updated.count !== 1) {
            throw new AppError(
              409,
              'Item da lista foi vinculado a outro pedido simultaneamente.',
              'LISTA_ITEM_CONFLITO',
            );
          }

          return;
        }

        if (!body.quantidadePedida || body.quantidadePedida <= 0) {
          throw new AppError(
            400,
            'Informe uma quantidade pedida maior que zero.',
            'QUANTIDADE_INVALIDA',
          );
        }

        let produto: {
          id: string;
          codigoErp: string | null;
          codigoFabricante: string | null;
          marca: string | null;
          descricao: string;
        } | null = null;

        if (body.produtoId) {
          produto = await tx.produto.findUnique({
            where: { id: body.produtoId },
            select: {
              id: true,
              codigoErp: true,
              codigoFabricante: true,
              marca: true,
              descricao: true,
            },
          });
          if (!produto) {
            throw new AppError(404, 'Produto não encontrado.', 'PRODUTO_NOT_FOUND');
          }
        } else if (
          !normalizeOptionalString(body.descricao) &&
          !normalizeOptionalString(body.codigo)
        ) {
          throw new AppError(
            400,
            'Informe um produto, uma descrição ou um código para adicionar ao pedido.',
            'ITEM_EXTRA_INVALIDO',
          );
        }

        await tx.pedidoItem.create({
          data: {
            pedidoId: pedido.id,
            produtoId: produto ? produto.id : null,
            descricaoSnapshot: buildDescricaoSnapshot({
              produto,
              marca: body.marca,
              descricao: body.descricao,
              codigo: body.codigo,
            }),
            quantidadePedida: body.quantidadePedida,
            quantidadeRecebida: 0,
            valorUnitario: body.valorUnitario ?? null,
            status: StatusPedidoItem.PENDENTE,
          },
        });
      });

      const pedido = await loadSerializedPedidoDetail(id, empresaId);
      return reply.status(201).send({ pedido });
    },
  );

  app.delete(
    '/api/pedidos/:id/itens/:itemId',
    { preHandler: [authenticate] },
    async (request) => {
      const { id, itemId } = itemParamsSchema.parse(request.params);
      const query = getPedidoQuerySchema.parse(request.query);
      const empresaId = resolveOptionalEmpresaIdFromRequest(request, query.empresaId);

      await prisma.$transaction(async (tx) => {
        const pedido = await tx.pedido.findFirst({
          where: {
            id,
            ...(empresaId ? { empresaId } : {}),
          },
          include: {
            itens: {
              select: {
                id: true,
                quantidadeRecebida: true,
              },
            },
          },
        });

        if (!pedido) {
          throw new AppError(404, 'Pedido não encontrado.', 'NOT_FOUND');
        }

        assertPedidoPermiteEditarItens(pedido);

        const targetItem = pedido.itens.find((item) => item.id === itemId);
        if (!targetItem) {
          throw new AppError(404, 'Item não encontrado neste pedido.', 'NOT_FOUND');
        }

        if (pedido.itens.length <= 1) {
          throw new AppError(
            400,
            'Não é possível remover o último item do pedido. Cancele o pedido se desejar encerrá-lo.',
            'PEDIDO_ULTIMO_ITEM',
          );
        }

        await tx.listaCompraItem.updateMany({
          where: { pedidoItemId: itemId },
          data: {
            status: StatusListaCompra.A_COMPRAR,
            pedidoItemId: null,
          },
        });

        await tx.pedidoItem.delete({
          where: { id: itemId },
        });
      });

      const pedido = await loadSerializedPedidoDetail(id, empresaId);
      return { pedido };
    },
  );
}
