import { Prisma, StatusPedido } from '@prisma/client';
import { z } from 'zod';
import { decimalToNumber } from '../lib/documento';
import { assertEmpresaAtiva } from '../lib/empresa';
import { AppError } from '../lib/errors';
import { prisma } from '../lib/prisma';
import type { ListPedidosQuery } from '../schemas/pedidos.schemas';
import { pedidoDetailInclude } from './pedidos-query-includes';
import { calcularResumoPedido } from './pedidos-regras';

export async function buscarSugestoesFornecedor(
  fornecedorId: string,
  produtoIdsRaw?: string,
) {
  const ids = produtoIdsRaw
    ? Array.from(new Set(produtoIdsRaw.split(',').map((s) => s.trim()).filter(Boolean)))
    : [];

  const validIds = ids.filter((id) => z.string().uuid().safeParse(id).success);
  if (validIds.length === 0) return { items: [] };

  const vinculos = await prisma.produtoFornecedor.findMany({
    where: { fornecedorId, produtoId: { in: validIds } },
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
}

export async function listarPedidos(empresaId: string, query: ListPedidosQuery) {
  await assertEmpresaAtiva(empresaId);

  const where: Prisma.PedidoWhereInput = { empresaId };
  if (query.status !== 'TODOS') where.status = query.status as StatusPedido;
  if (query.fornecedorId) where.fornecedorId = query.fornecedorId;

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
          select: { id: true, tipo: true, documento: true, razaoSocial: true, nomeFantasia: true },
        },
        criadoPor: { select: { id: true, nome: true } },
        itens: {
          select: { quantidadePedida: true, quantidadeRecebida: true, valorUnitario: true, status: true },
        },
        _count: { select: { itens: true, xmlImportacoes: true } },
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
}

export async function loadSerializedPedidoDetail(pedidoId: string, empresaId?: string) {
  const pedido = await prisma.pedido.findFirst({
    where: { id: pedidoId, ...(empresaId ? { empresaId } : {}) },
    include: pedidoDetailInclude,
  });
  if (!pedido) throw new AppError(404, 'Pedido não encontrado.', 'NOT_FOUND');

  const produtoIds = Array.from(
    new Set(pedido.itens.map((item) => item.produtoId).filter((id): id is string => Boolean(id))),
  );
  const vinculosMap = new Map<
    string,
    { codigoFornecedor: string; ultimoValorCompra: number | null; fatorConversao: number }
  >();

  if (produtoIds.length > 0) {
    const vinculos = await prisma.produtoFornecedor.findMany({
      where: { fornecedorId: pedido.fornecedorId, produtoId: { in: produtoIds } },
      select: { produtoId: true, codigoFornecedor: true, ultimoValorCompra: true, fatorConversao: true },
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
      vinculoFornecedor: (item.produtoId ? vinculosMap.get(item.produtoId) : undefined) ?? null,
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
