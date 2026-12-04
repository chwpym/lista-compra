import { z } from 'zod';

export const xmlIdParamsSchema = z.object({
  id: z.string().uuid('ID de NF-e inválido'),
});

export const xmlItemParamsSchema = z.object({
  id: z.string().uuid('ID de NF-e inválido'),
  itemId: z.string().uuid('ID de item da NF-e inválido'),
});

export const listXmlQuerySchema = z.object({
  empresaId: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  status: z.enum(['PENDENTE_CONFERENCIA', 'CONFERIDO', 'TODOS']).default('TODOS'),
  fornecedorId: z.string().uuid('Fornecedor inválido').optional(),
  q: z.string().trim().optional(),
});

export const getXmlQuerySchema = z.object({
  empresaId: z.string().optional(),
});

export const importarXmlFieldsSchema = z.object({
  empresaId: z.string().optional(),
  pedidoId: z
    .string()
    .trim()
    .transform((v) => (v.length > 0 ? v : undefined))
    .pipe(z.string().uuid('Pedido inválido').optional())
    .optional(),
});

export const patchXmlPedidoBodySchema = z.object({
  empresaId: z.string().optional(),
  pedidoId: z.string().uuid('Pedido inválido').nullable(),
});

const fatorSchema = z.coerce
  .number()
  .positive('Fator de conversão deve ser maior que zero')
  .max(100000, 'Fator de conversão muito alto');

export const patchXmlItemBodySchema = z.object({
  empresaId: z.string().optional(),
  produtoId: z.string().uuid('Produto inválido').nullable(),
  pedidoItemId: z.string().uuid('Item do pedido inválido').nullable().optional(),
  fatorConversao: fatorSchema.optional(),
});

export const confirmarXmlBodySchema = z.object({
  empresaId: z.string().optional(),
  itens: z
    .array(
      z.object({
        xmlItemId: z.string().uuid('Item da NF-e inválido'),
        produtoId: z.string().uuid('Produto inválido').nullable(),
        ignorar: z.boolean().optional(),
        pedidoItemId: z.string().uuid('Item do pedido inválido').nullable().optional(),
        fatorConversao: fatorSchema,
      }),
    )
    .min(1, 'Informe a decisão de cada item da NF-e'),
  decisoesSaldo: z
    .array(
      z.object({
        pedidoItemId: z.string().uuid('Item do pedido inválido'),
        acao: z.enum(['DEVOLVER_LISTA', 'AGUARDAR_NF', 'ENCERRAR']),
      }),
    )
    .default([]),
});

export type ListXmlQuery = z.infer<typeof listXmlQuerySchema>;
export type PatchXmlItemBody = z.infer<typeof patchXmlItemBodySchema>;
export type ConfirmarXmlBody = z.infer<typeof confirmarXmlBodySchema>;
