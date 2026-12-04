import type { Prisma } from '@prisma/client';

export const pedidoDetailInclude = {
  empresa: {
    select: { id: true, codigoErp: true, razaoSocial: true },
  },
  fornecedor: {
    select: {
      id: true,
      tipo: true,
      papel: true,
      documento: true,
      razaoSocial: true,
      nomeFantasia: true,
      telefone: true,
      email: true,
    },
  },
  criadoPor: {
    select: { id: true, nome: true },
  },
  itens: {
    include: {
      produto: {
        select: {
          id: true,
          codigoErp: true,
          codigoFabricante: true,
          ean: true,
          marca: true,
          descricao: true,
          aplicacao: true,
          unidade: true,
        },
      },
      listaCompraItens: {
        select: {
          id: true,
          urgente: true,
          observacao: true,
          createdAt: true,
          criadoPor: { select: { id: true, nome: true } },
        },
      },
    },
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
  },
  xmlImportacoes: {
    select: {
      id: true,
      numeroNf: true,
      serie: true,
      chaveAcesso: true,
      dataEmissao: true,
      valorTotal: true,
      status: true,
      conferidoEm: true,
    },
    orderBy: { createdAt: 'desc' },
  },
} satisfies Prisma.PedidoInclude;
