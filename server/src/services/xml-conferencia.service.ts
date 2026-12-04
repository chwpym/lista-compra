import { StatusPedido, StatusXmlImportacao, type StatusListaCompra } from '@prisma/client';
import { decimalToNumber } from '../lib/documento';
import { AppError } from '../lib/errors';
import { prisma } from '../lib/prisma';
import {
  planejarConferencia,
  type DecisaoItemXml,
  type DecisaoSaldo,
} from './xml-conferencia-regras';
import { xmlConferenciaSelect, type ConferenciaTxClient } from './xml-conferencia-tx.types';

export interface ConferenciaParams {
  xmlId: string;
  empresaId?: string;
  usuarioId: string;
  agora: Date;
  itens: DecisaoItemXml[];
  decisoesSaldo: DecisaoSaldo[];
}

export interface ConferenciaResumo {
  xmlId: string;
  fornecedoresAtualizados: number;
  pedidoId: string | null;
  pedidoStatus: StatusPedido | null;
  itensRecebidos: number;
  itensDevolvidosLista: number;
  itensAguardando: number;
  itensEncerrados: number;
  itensIgnorados: number;
}

const num = (value: Parameters<typeof decimalToNumber>[0]): number => decimalToNumber(value) ?? 0;

export async function executarConferenciaTx(
  tx: ConferenciaTxClient,
  params: ConferenciaParams,
): Promise<ConferenciaResumo> {
  const xml = await tx.xmlImportacao.findFirst({
    where: { id: params.xmlId, ...(params.empresaId ? { empresaId: params.empresaId } : {}) },
    select: xmlConferenciaSelect,
  });
  if (!xml) throw new AppError(404, 'NF-e importada não encontrada.', 'NOT_FOUND');
  if (xml.status !== StatusXmlImportacao.PENDENTE_CONFERENCIA) {
    throw new AppError(409, 'Esta NF-e já foi conferida.', 'XML_JA_CONFERIDO');
  }

  // Trava otimista: só uma transação consegue mudar PENDENTE → CONFERIDO.
  const claim = await tx.xmlImportacao.updateMany({
    where: { id: xml.id, status: StatusXmlImportacao.PENDENTE_CONFERENCIA },
    data: { status: StatusXmlImportacao.CONFERIDO, conferidoEm: params.agora },
  });
  if (claim.count !== 1) {
    throw new AppError(409, 'Esta NF-e acabou de ser conferida por outro usuário.', 'XML_JA_CONFERIDO');
  }

  if (xml.pedido && xml.pedido.status !== StatusPedido.ABERTO && xml.pedido.status !== StatusPedido.PARCIAL) {
    throw new AppError(409, 'O pedido vinculado não está mais Aberto/Parcial. Remova o vínculo para continuar.', 'PEDIDO_NAO_RECEBIVEL');
  }

  const produtoIds = Array.from(
    new Set(params.itens.filter((d) => !d.ignorar && d.produtoId).map((d) => d.produtoId as string)),
  );
  if (produtoIds.length > 0) {
    const encontrados = await tx.produto.findMany({ where: { id: { in: produtoIds } }, select: { id: true } });
    if (encontrados.length !== produtoIds.length) {
      throw new AppError(400, 'Um ou mais produtos vinculados não existem mais no cadastro.', 'PRODUTO_NOT_FOUND');
    }
  }

  const plano = planejarConferencia({
    empresaId: xml.empresaId,
    usuarioId: params.usuarioId,
    fornecedorId: xml.fornecedorId,
    dataEmissao: xml.dataEmissao,
    agora: params.agora,
    itensXml: xml.itens.map((i) => ({ id: i.id, numeroItemXml: i.numeroItemXml, cProd: i.cProd, qCom: num(i.qCom), vUnCom: num(i.vUnCom) })),
    decisoes: params.itens,
    pedidoItens: xml.pedido
      ? xml.pedido.itens.map((pi) => ({
          ...pi,
          quantidadePedida: num(pi.quantidadePedida),
          quantidadeRecebida: num(pi.quantidadeRecebida),
        }))
      : null,
    decisoesSaldo: params.decisoesSaldo,
  });

  for (const { id, ...data } of plano.itensXml) {
    await tx.xmlImportacaoItem.update({ where: { id }, data, select: { id: true } });
  }

  for (const vinculo of plano.produtoFornecedor) {
    const { codigoFornecedor, ...dados } = vinculo;
    await tx.produtoFornecedor.upsert({
      where: { fornecedorId_codigoFornecedor: { fornecedorId: xml.fornecedorId, codigoFornecedor } },
      create: { ...dados, fornecedorId: xml.fornecedorId, codigoFornecedor },
      update: dados,
      select: { id: true },
    });
  }

  for (const { id, ...data } of plano.pedidoItens) {
    await tx.pedidoItem.update({ where: { id }, data, select: { id: true } });
  }

  const listaPorStatus = new Map<StatusListaCompra, string[]>();
  for (const { id, status } of plano.listaStatus) {
    listaPorStatus.set(status, [...(listaPorStatus.get(status) ?? []), id]);
  }
  for (const [status, ids] of listaPorStatus) {
    await tx.listaCompraItem.updateMany({ where: { id: { in: ids } }, data: { status } });
  }

  for (const novo of plano.listaNovos) {
    await tx.listaCompraItem.create({ data: novo, select: { id: true } });
  }

  if (xml.pedido && plano.pedidoStatus) {
    await tx.pedido.update({ where: { id: xml.pedido.id }, data: { status: plano.pedidoStatus }, select: { id: true } });
  }

  return {
    xmlId: xml.id,
    fornecedoresAtualizados: plano.produtoFornecedor.length,
    pedidoId: xml.pedido?.id ?? null,
    pedidoStatus: xml.pedido ? plano.pedidoStatus : null,
    ...plano.resumo,
  };
}

export async function confirmarConferencia(params: ConferenciaParams): Promise<ConferenciaResumo> {
  return prisma.$transaction((tx) => executarConferenciaTx(tx, params), { timeout: 30_000 });
}
