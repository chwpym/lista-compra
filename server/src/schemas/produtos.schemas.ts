import { z } from 'zod';

export const produtoIdParamsSchema = z.object({
  id: z.string().uuid('ID de produto inválido'),
});

export const produtoFornecedorParamsSchema = z.object({
  produtoId: z.string().uuid('ID de produto inválido'),
});

export const vinculoParamsSchema = z.object({
  produtoId: z.string().uuid('ID de produto inválido'),
  vinculoId: z.string().uuid('ID de vínculo inválido'),
});

export const listProdutosQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
  q: z.string().trim().optional(),
  modoBusca: z.enum(['contains', 'startsWith']).default('contains'),
  semCodigoErp: z.enum(['true', 'false']).optional(),
  ativo: z.enum(['true', 'false', 'all']).default('true'),
});

export const sugestoesReposicaoQuerySchema = z.object({
  empresaId: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
  q: z.string().trim().optional(),
});

const optionalEstoqueMinimoSchema = z.preprocess(
  (val) => (val === '' || val === undefined ? null : val),
  z.union([
    z.coerce
      .number()
      .min(0, 'Estoque mínimo não pode ser negativo')
      .max(999999, 'Estoque mínimo muito alto'),
    z.null(),
  ]),
);

export const produtoBodySchema = z.object({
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
  estoqueMinimo: optionalEstoqueMinimoSchema.optional(),
  ativo: z.boolean().optional(),
});

export const produtoStatusBodySchema = z.object({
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

export const createVinculoBodySchema = z.object({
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

export const updateVinculoBodySchema = z.object({
  codigoFornecedor: z
    .string()
    .trim()
    .min(1, 'Código no fornecedor é obrigatório')
    .max(100, 'Código no fornecedor muito longo'),
  fatorConversao: z.coerce
    .number()
    .positive('Fator de conversão deve ser maior que zero'),
});

export type ListProdutosQuery = z.infer<typeof listProdutosQuerySchema>;
export type SugestoesReposicaoQuery = z.infer<typeof sugestoesReposicaoQuerySchema>;
export type ProdutoBody = z.infer<typeof produtoBodySchema>;
export type CreateVinculoBody = z.infer<typeof createVinculoBodySchema>;
export type UpdateVinculoBody = z.infer<typeof updateVinculoBodySchema>;
