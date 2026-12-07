import { z } from 'zod';
import { isValidCnpj, onlyDigits } from '../lib/documento';

export const empresaIdParamsSchema = z.object({
  id: z.string().uuid('ID de empresa inválido'),
});

export const empresaBodySchema = z.object({
  codigoErp: z
    .string()
    .trim()
    .min(1, 'Código ERP é obrigatório')
    .max(30, 'Código ERP muito longo'),
  razaoSocial: z
    .string()
    .trim()
    .min(2, 'Razão Social deve ter ao menos 2 caracteres')
    .max(200, 'Razão Social muito longa'),
  cnpj: z
    .string()
    .max(20, 'CNPJ muito longo')
    .nullable()
    .optional()
    .refine(
      (val) => {
        if (!val || val.trim().length === 0) return true;
        return isValidCnpj(onlyDigits(val));
      },
      { message: 'CNPJ inválido. Informe 14 dígitos válidos.' },
    ),
});

export const empresaStatusBodySchema = z.object({
  ativa: z.boolean(),
});

export type EmpresaBody = z.infer<typeof empresaBodySchema>;
