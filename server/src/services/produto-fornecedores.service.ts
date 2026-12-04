import type { Prisma, ProdutoFornecedor } from '@prisma/client';
import { decimalToNumber } from '../lib/documento';
import { prisma } from '../lib/prisma';

export interface FornecedorResumo {
  id: string;
  razaoSocial: string;
  nomeFantasia: string | null;
  documento: string;
}

export const fornecedorResumoSelect = {
  id: true,
  razaoSocial: true,
  nomeFantasia: true,
  documento: true,
} satisfies Prisma.PessoaSelect;

export type ProdutoFornecedorWithPessoa = ProdutoFornecedor & {
  fornecedor: FornecedorResumo;
};

export function serializeVinculo(vinculo: ProdutoFornecedorWithPessoa) {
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

import { PapelPessoa } from '@prisma/client';
import { AppError } from '../lib/errors';
import type { CreateVinculoBody, UpdateVinculoBody } from '../schemas/produtos.schemas';

export async function ensureVinculoNotConflicting(params: {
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
      produto: { select: { codigoErp: true, descricao: true } },
      fornecedor: { select: { razaoSocial: true, nomeFantasia: true } },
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

export async function listarVinculosProduto(produtoId: string) {
  const produto = await prisma.produto.findUnique({
    where: { id: produtoId },
    select: { id: true },
  });
  if (!produto) throw new AppError(404, 'Produto não encontrado', 'NOT_FOUND');

  const vinculos = await prisma.produtoFornecedor.findMany({
    where: { produtoId },
    include: { fornecedor: { select: fornecedorResumoSelect } },
    orderBy: [
      { dataUltimaCompra: { sort: 'desc', nulls: 'last' } },
      { fornecedor: { razaoSocial: 'asc' } },
    ],
  });

  return vinculos.map(serializeVinculo);
}

export async function criarVinculoProduto(produtoId: string, body: CreateVinculoBody) {
  const [produto, fornecedor] = await Promise.all([
    prisma.produto.findUnique({ where: { id: produtoId }, select: { id: true } }),
    prisma.pessoa.findUnique({
      where: { id: body.fornecedorId },
      select: { id: true, papel: true },
    }),
  ]);

  if (!produto) throw new AppError(404, 'Produto não encontrado', 'NOT_FOUND');
  if (!fornecedor) throw new AppError(404, 'Fornecedor não encontrado', 'FORNECEDOR_NOT_FOUND');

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
    include: { fornecedor: { select: fornecedorResumoSelect } },
  });

  return serializeVinculo(vinculo);
}

export async function atualizarVinculoProduto(
  produtoId: string,
  vinculoId: string,
  body: UpdateVinculoBody,
) {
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
    data: { codigoFornecedor: body.codigoFornecedor, fatorConversao: body.fatorConversao },
    include: { fornecedor: { select: fornecedorResumoSelect } },
  });

  return serializeVinculo(vinculo);
}

export async function removerVinculoProduto(produtoId: string, vinculoId: string) {
  const existing = await prisma.produtoFornecedor.findFirst({
    where: { id: vinculoId, produtoId },
    select: { id: true },
  });
  if (!existing) {
    throw new AppError(404, 'Vínculo produto-fornecedor não encontrado', 'NOT_FOUND');
  }

  await prisma.produtoFornecedor.delete({ where: { id: vinculoId } });
}
