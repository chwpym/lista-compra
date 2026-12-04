import { z } from 'zod';

const optionalQuantidadeNumber = z.union([
  z.coerce
    .number()
    .positive('Quantidade deve ser maior que zero')
    .max(999999, 'Quantidade muito alta'),
  z.null(),
]);

const createQuantidadeSchema = z.preprocess(
  (val) => (val === '' || val === undefined ? null : val),
  optionalQuantidadeNumber,
);

const updateQuantidadeSchema = z.preprocess(
  (val) => (val === '' ? null : val),
  optionalQuantidadeNumber.optional(),
);

export const listaItemIdParamsSchema = z.object({
  id: z.string().uuid('ID de item da lista inválido'),
});

export const listListaQuerySchema = z.object({
  empresaId: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(30),
  status: z
    .enum(['A_COMPRAR', 'EM_PEDIDO', 'CONCLUIDO', 'CANCELADO', 'TODOS'])
    .default('A_COMPRAR'),
  urgente: z.enum(['true', 'false']).optional(),
  q: z.string().trim().optional(),
});

export const resumoListaQuerySchema = z.object({
  empresaId: z.string().optional(),
});

export const createListaItemBodySchema = z.object({
  empresaId: z.string().optional(),
  produtoId: z.string().uuid('ID de produto inválido').nullable().optional(),
  codigoLivre: z.string().max(80).nullable().optional(),
  marcaLivre: z.string().max(80).nullable().optional(),
  descricaoLivre: z.string().max(255).nullable().optional(),
  aplicacaoLivre: z.string().max(255).nullable().optional(),
  quantidade: createQuantidadeSchema.default(null),
  urgente: z.boolean().default(false),
  observacao: z.string().max(500).nullable().optional(),
  cadastrarProduto: z.boolean().default(false),
});

export const createListaLoteItemSchema = z.object({
  produtoId: z.string().uuid('ID de produto inválido'),
  quantidade: createQuantidadeSchema.default(null),
  urgente: z.boolean().default(false),
  observacao: z.string().max(500).nullable().optional(),
});

export const createListaLoteBodySchema = z.object({
  empresaId: z.string().optional(),
  itens: z
    .array(createListaLoteItemSchema)
    .min(1, 'Selecione ao menos um produto para adicionar à lista')
    .max(200, 'Máximo de 200 itens por inclusão em lote'),
});

export const updateListaItemBodySchema = z.object({
  empresaId: z.string().optional(),
  codigoLivre: z.string().max(80).nullable().optional(),
  marcaLivre: z.string().max(80).nullable().optional(),
  descricaoLivre: z.string().max(255).nullable().optional(),
  aplicacaoLivre: z.string().max(255).nullable().optional(),
  quantidade: updateQuantidadeSchema,
  urgente: z.boolean().optional(),
  observacao: z.string().max(500).nullable().optional(),
});

export const cancelarListaItemBodySchema = z
  .object({
    empresaId: z.string().optional(),
  })
  .optional();

export type ListListaQuery = z.infer<typeof listListaQuerySchema>;
export type CreateListaItemBody = z.infer<typeof createListaItemBodySchema>;
export type CreateListaLoteBody = z.infer<typeof createListaLoteBodySchema>;
export type UpdateListaItemBody = z.infer<typeof updateListaItemBodySchema>;
