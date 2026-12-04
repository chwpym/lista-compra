import { PapelPessoa, TipoPessoa } from '@prisma/client';
import { z } from 'zod';
import { isValidCnpj, isValidCpf, onlyDigits } from '../lib/documento';

export const pessoaIdParamsSchema = z.object({
  id: z.string().uuid('ID de pessoa inválido'),
});

export const listPessoasQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  q: z.string().trim().optional(),
  modoBusca: z.enum(['contains', 'startsWith']).default('contains'),
  papel: z.nativeEnum(PapelPessoa).optional(),
  tipo: z.nativeEnum(TipoPessoa).optional(),
  ativo: z.enum(['true', 'false', 'all']).default('true'),
});

export const pessoaBodySchema = z
  .object({
    codigoErp: z.string().max(60).nullable().optional(),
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
    cep: z
      .string()
      .max(15)
      .nullable()
      .optional()
      .refine(
        (val) => {
          if (!val || val.trim().length === 0) return true;
          return onlyDigits(val).length === 8;
        },
        { message: 'CEP inválido. Informe 8 dígitos.' },
      ),
    logradouro: z.string().max(200).nullable().optional(),
    numero: z.string().max(30).nullable().optional(),
    complemento: z.string().max(120).nullable().optional(),
    bairro: z.string().max(120).nullable().optional(),
    cidade: z.string().max(120).nullable().optional(),
    uf: z
      .string()
      .max(2)
      .nullable()
      .optional()
      .refine(
        (val) => {
          if (!val || val.trim().length === 0) return true;
          return /^[A-Za-z]{2}$/.test(val.trim());
        },
        { message: 'UF inválida. Informe 2 letras (ex.: SP).' },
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

export const pessoaStatusBodySchema = z.object({
  ativo: z.boolean(),
});

export type ListPessoasQuery = z.infer<typeof listPessoasQuerySchema>;
export type PessoaBody = z.infer<typeof pessoaBodySchema>;
