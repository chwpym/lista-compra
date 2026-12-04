import { Prisma, StatusPedido, StatusXmlImportacao } from '@prisma/client';
import { decimalToNumber } from '../lib/documento';
import { assertEmpresaAtiva } from '../lib/empresa';
import { AppError } from '../lib/errors';
import { prisma } from '../lib/prisma';
import type { ListXmlQuery } from '../schemas/xml.schemas';
import { carregarContextoMatching, produtoResumoSelect } from './xml-matching-contexto';
import { classificarItemPersistido, type MatchResultado } from './xml-matching.service';

const fornecedorSelect = {
  id: true, tipo: true, documento: true, razaoSocial: true, nomeFantasia: true, telefone: true, cidade: true, uf: true, createdAt: true,
} satisfies Prisma.PessoaSelect;

const num = (v: Prisma.Decimal | number | null): number => decimalToNumber(v) ?? 0;

export async function listarXml(empresaId: string, query: ListXmlQuery) {
  await assertEmpresaAtiva(empresaId);
  const where: Prisma.XmlImportacaoWhereInput = { empresaId };
  if (query.status !== 'TODOS') where.status = query.status;
  if (query.fornecedorId) where.fornecedorId = query.fornecedorId;
  if (query.q) {
    const q = query.q;
    const or: Prisma.XmlImportacaoWhereInput[] = [
      { numeroNf: { contains: q, mode: 'insensitive' } },
      { chaveAcesso: { contains: q.replace(/\s/g, '') } },
      { fornecedor: { OR: [
        { razaoSocial: { contains: q, mode: 'insensitive' } },
        { nomeFantasia: { contains: q, mode: 'insensitive' } },
        { documento: { contains: q.replace(/\D/g, '') || q } },
      ] } },
    ];
    const numero = Number(q.replace(/^#/, ''));
    if (Number.isInteger(numero) && numero > 0 && numero < 2_147_483_647) or.push({ pedido: { numero } });
    where.OR = or;
  }

  const [total, rows] = await prisma.$transaction([
    prisma.xmlImportacao.count({ where }),
    prisma.xmlImportacao.findMany({
      where,
      include: {
        fornecedor: { select: fornecedorSelect },
        pedido: { select: { id: true, numero: true, status: true } },
        itens: { select: { produtoId: true } },
      },
      orderBy: [{ createdAt: 'desc' }],
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
    }),
  ]);

  return {
    items: rows.map(({ itens, valorTotal, ...xml }) => {
      const vinculados = itens.filter((i) => i.produtoId !== null).length;
      return {
        ...xml,
        valorTotal: num(valorTotal),
        totalItens: itens.length,
        resumoVinculos: { total: itens.length, vinculados, semVinculo: itens.length - vinculados },
      };
    }),
    pagination: {
      page: query.page,
      pageSize: query.pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
    },
  };
}

export async function carregarXmlDetalhe(xmlId: string, empresaId?: string) {
  const xml = await prisma.xmlImportacao.findFirst({
    where: { id: xmlId, ...(empresaId ? { empresaId } : {}) },
    include: {
      fornecedor: { select: fornecedorSelect },
      importadoPor: { select: { id: true, nome: true } },
      pedido: {
        select: {
          id: true, numero: true, status: true, createdAt: true,
          itens: {
            select: {
              id: true, produtoId: true, descricaoSnapshot: true, quantidadePedida: true,
              quantidadeRecebida: true, valorUnitario: true, status: true, produto: { select: produtoResumoSelect },
            },
            orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
          },
        },
      },
      itens: { include: { produto: { select: produtoResumoSelect } }, orderBy: { numeroItemXml: 'asc' } },
    },
  });
  if (!xml) throw new AppError(404, 'NF-e importada não encontrada.', 'NOT_FOUND');

  const pendente = xml.status === StatusXmlImportacao.PENDENTE_CONFERENCIA;
  const itensBase = xml.itens.map((i) => ({ cProd: i.cProd, cEan: i.cEan, produtoId: i.produtoId }));
  const ctx = pendente ? await carregarContextoMatching(prisma, xml.fornecedorId, itensBase) : null;

  const itens = xml.itens.map((item) => {
    const match: MatchResultado = ctx
      ? classificarItemPersistido(item, ctx)
      : { matchTipo: item.produtoId ? 'EXATO_FORNECEDOR' : 'SEM_VINCULO', produtoId: item.produtoId, fatorConversao: 1, sugestaoProdutoId: null, origemSugestao: null };
    const sugerido = match.sugestaoProdutoId ? ctx?.produtosPorId.get(match.sugestaoProdutoId) : undefined;
    return {
      id: item.id,
      numeroItemXml: item.numeroItemXml,
      cProd: item.cProd,
      cEan: item.cEan,
      xProd: item.xProd,
      uCom: item.uCom,
      qCom: num(item.qCom),
      vUnCom: num(item.vUnCom),
      vProd: num(item.vProd),
      produtoId: item.produtoId,
      produto: item.produto,
      pedidoItemId: item.pedidoItemId,
      fatorConversao: num(item.fatorConversao) || 1,
      quantidadeConvertida: num(item.quantidadeConvertida),
      matchTipo: match.matchTipo,
      sugestaoProduto: sugerido && match.origemSugestao
        ? { produto: sugerido, origemSugestao: match.origemSugestao, fatorConversaoSugerido: 1 }
        : null,
    };
  });

  const pedidosDisponiveisFornecedor = pendente
    ? await prisma.pedido.findMany({
        where: { empresaId: xml.empresaId, fornecedorId: xml.fornecedorId, status: { in: [StatusPedido.ABERTO, StatusPedido.PARCIAL] } },
        select: { id: true, numero: true, status: true, createdAt: true, _count: { select: { itens: true } } },
        orderBy: { createdAt: 'desc' },
        take: 50,
      })
    : [];

  const vinculados = itens.filter((i) => i.produtoId).length;
  const sugestoes = itens.filter((i) => !i.produtoId && i.sugestaoProduto).length;

  return {
    id: xml.id,
    empresaId: xml.empresaId,
    fornecedorId: xml.fornecedorId,
    pedidoId: xml.pedidoId,
    chaveAcesso: xml.chaveAcesso,
    numeroNf: xml.numeroNf,
    serie: xml.serie,
    dataEmissao: xml.dataEmissao,
    valorTotal: num(xml.valorTotal),
    status: xml.status,
    conferidoEm: xml.conferidoEm,
    createdAt: xml.createdAt,
    importadoPor: xml.importadoPor,
    fornecedor: xml.fornecedor,
    fornecedorCriadoPeloXml: Math.abs(xml.fornecedor.createdAt.getTime() - xml.createdAt.getTime()) < 60_000,
    pedido: xml.pedido
      ? {
          ...xml.pedido,
          itens: xml.pedido.itens.map((pi) => {
            const pedida = num(pi.quantidadePedida);
            const recebida = num(pi.quantidadeRecebida);
            return {
              ...pi,
              quantidadePedida: pedida,
              quantidadeRecebida: recebida,
              saldoFaltante: Math.max(0, Number((pedida - recebida).toFixed(4))),
              valorUnitario: decimalToNumber(pi.valorUnitario),
            };
          }),
        }
      : null,
    pedidosDisponiveisFornecedor: pedidosDisponiveisFornecedor.map(({ _count, ...p }) => ({ ...p, totalItens: _count.itens })),
    itens,
    resumoVinculos: { total: itens.length, vinculados, sugestoes, semVinculo: itens.length - vinculados - sugestoes },
  };
}
