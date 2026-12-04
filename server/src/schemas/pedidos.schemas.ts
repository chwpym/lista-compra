import { StatusPedido } from '@prisma/client';
import { z } from 'zod';

export const pedidoIdParamsSchema = z.object({
  id: z.string().uuid('ID de pedido inválido'),
});

export const pedidoItemParamsSchema = z.object({
  id: z.string().uuid('ID de pedido inválido'),
  itemId: z.string().uuid('ID de item do pedido inválido'),
});

export const listPedidosQuerySchema = z.object({
  empresaId: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  status: z
    .enum(['ABERTO', 'PARCIAL', 'CONCLUIDO', 'CANCELADO', 'TODOS'])
    .default('TODOS'),
  fornecedorId: z.string().uuid('Fornecedor inválido').optional(),
  q: z.string().trim().optional(),
});

export const getPedidoQuerySchema = z.object({
  empresaId: z.string().optional(),
});

export const sugestoesFornecedorQuerySchema = z.object({
  fornecedorId: z.string().uuid('Fornecedor inválido'),
  produtoIds: z.string().trim().optional(),
});

export const itemListaInputSchema = z.object({
  listaItemId: z.string().uuid('ID de item da lista inválido'),
  quantidadePedida: z.coerce
    .number()
    .positive('Quantidade pedida deve ser maior que zero')
    .max(999999, 'Quantidade muito alta')
    .optional(),
  valorUnitario: z
    .union([
      z.coerce.number().nonnegative('Valor unitário não pode ser negativo'),
      z.null(),
    ])
    .optional(),
});

export const itemExtraInputSchema = z.object({
  produtoId: z.string().uuid('ID de produto inválido').nullable().optional(),
  codigo: z.string().max(80).nullable().optional(),
  marca: z.string().max(80).nullable().optional(),
  descricao: z.string().max(255).nullable().optional(),
  quantidadePedida: z.coerce
    .number()
    .positive('Quantidade pedida deve ser maior que zero')
    .max(999999, 'Quantidade muito alta'),
  valorUnitario: z
    .union([
      z.coerce.number().nonnegative('Valor unitário não pode ser negativo'),
      z.null(),
    ])
    .optional(),
});

export const createPedidoBodySchema = z.object({
  empresaId: z.string().optional(),
  fornecedorId: z.string().uuid('Fornecedor inválido'),
  observacao: z.string().max(500).nullable().optional(),
  listaItemIds: z.array(z.string().uuid('ID de item da lista inválido')).default([]),
  itensLista: z.array(itemListaInputSchema).default([]),
  itensExtras: z.array(itemExtraInputSchema).default([]),
});

export const cancelarPedidoBodySchema = z
  .object({
    empresaId: z.string().optional(),
    devolverItensParaLista: z.boolean().default(true),
  })
  .default({ devolverItensParaLista: true });

export const patchPedidoStatusBodySchema = z.object({
  status: z.literal(StatusPedido.CANCELADO, {
    errorMap: () => ({
      message: 'Transição manual permitida apenas para CANCELADO nesta etapa.',
    }),
  }),
  empresaId: z.string().optional(),
  devolverItensParaLista: z.boolean().default(true),
});

export const addPedidoItemBodySchema = z.object({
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
    .union([
      z.coerce.number().nonnegative('Valor unitário não pode ser negativo'),
      z.null(),
    ])
    .optional(),
});

export type ListPedidosQuery = z.infer<typeof listPedidosQuerySchema>;
export type CreatePedidoBody = z.infer<typeof createPedidoBodySchema>;
export type AddPedidoItemBody = z.infer<typeof addPedidoItemBodySchema>;
