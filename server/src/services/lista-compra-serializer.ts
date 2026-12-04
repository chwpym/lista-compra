import type { Prisma } from '@prisma/client';
import { decimalToNumber } from '../lib/documento';

export const listaCompraInclude = {
  produto: {
    include: {
      _count: {
        select: { fornecedores: true },
      },
    },
  },
  criadoPor: {
    select: {
      id: true,
      nome: true,
    },
  },
  pedidoItem: {
    select: {
      id: true,
      pedidoId: true,
      quantidadePedida: true,
      quantidadeRecebida: true,
      valorUnitario: true,
      status: true,
      pedido: {
        select: {
          id: true,
          numero: true,
          status: true,
          fornecedor: {
            select: {
              id: true,
              razaoSocial: true,
              nomeFantasia: true,
            },
          },
        },
      },
    },
  },
  origemPedidoItem: {
    select: {
      id: true,
      pedidoId: true,
      pedido: {
        select: {
          id: true,
          numero: true,
        },
      },
    },
  },
} satisfies Prisma.ListaCompraItemInclude;

type ListaCompraItemDetailed = Prisma.ListaCompraItemGetPayload<{
  include: typeof listaCompraInclude;
}>;

export function serializeListaItem(item: ListaCompraItemDetailed) {
  return {
    id: item.id,
    empresaId: item.empresaId,
    produtoId: item.produtoId,
    codigoLivre: item.codigoLivre,
    marcaLivre: item.marcaLivre,
    descricaoLivre: item.descricaoLivre,
    aplicacaoLivre: item.aplicacaoLivre,
    quantidade: decimalToNumber(item.quantidade),
    urgente: item.urgente,
    observacao: item.observacao,
    status: item.status,
    criadoPorId: item.criadoPorId,
    pedidoItemId: item.pedidoItemId,
    origemPedidoItemId: item.origemPedidoItemId,
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
    criadoPor: item.criadoPor,
    produto: item.produto
      ? {
          id: item.produto.id,
          codigoErp: item.produto.codigoErp,
          codigoFabricante: item.produto.codigoFabricante,
          ean: item.produto.ean,
          marca: item.produto.marca,
          descricao: item.produto.descricao,
          aplicacao: item.produto.aplicacao,
          unidade: item.produto.unidade,
          estoqueErp: decimalToNumber(item.produto.estoqueErp),
          estoqueMinimo: decimalToNumber(item.produto.estoqueMinimo),
          precoVendaErp: decimalToNumber(item.produto.precoVendaErp),
          custoMedioErp: decimalToNumber(item.produto.custoMedioErp),
          ativo: item.produto.ativo,
          _count: item.produto._count,
        }
      : null,
    pedidoItem: item.pedidoItem
      ? {
          id: item.pedidoItem.id,
          pedidoId: item.pedidoItem.pedidoId,
          quantidadePedida: decimalToNumber(item.pedidoItem.quantidadePedida) ?? 0,
          quantidadeRecebida: decimalToNumber(item.pedidoItem.quantidadeRecebida) ?? 0,
          valorUnitario: decimalToNumber(item.pedidoItem.valorUnitario),
          status: item.pedidoItem.status,
          pedido: item.pedidoItem.pedido,
        }
      : null,
    origemPedidoItem: item.origemPedidoItem,
  };
}
