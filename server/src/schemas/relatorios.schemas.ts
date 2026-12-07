import { z } from 'zod';

const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/;

function isValidCalendarDate(value: string): boolean {
  if (!isoDateRegex.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

const dateYmdSchema = z
  .string()
  .trim()
  .refine(isValidCalendarDate, 'Data inválida. Use o formato YYYY-MM-DD.');

export const historicoPrecosQuerySchema = z.object({
  empresaId: z.string().trim().optional(),
});

export const relatorioComprasQuerySchema = z
  .object({
    empresaId: z.string().trim().optional(),
    dataInicio: dateYmdSchema.optional(),
    dataFim: dateYmdSchema.optional(),
    fornecedorId: z.string().uuid('Fornecedor inválido.').optional(),
    q: z.string().trim().max(120, 'Busca muito longa.').optional(),
  })
  .superRefine((data, ctx) => {
    if (data.dataInicio && data.dataFim && data.dataInicio > data.dataFim) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['dataInicio'],
        message: 'A data inicial deve ser menor ou igual à data final.',
      });
    }
  });

export type HistoricoPrecosQuery = z.infer<typeof historicoPrecosQuerySchema>;
export type RelatorioComprasQuery = z.infer<typeof relatorioComprasQuerySchema>;
