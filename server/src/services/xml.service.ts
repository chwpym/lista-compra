import { PapelPessoa, StatusXmlImportacao, TipoPessoa } from '@prisma/client';
import { decimalToNumber } from '../lib/documento';
import { assertEmpresaAtiva } from '../lib/empresa';
import { AppError } from '../lib/errors';
import { round4 } from '../lib/numeros';
import { prisma } from '../lib/prisma';
import type { PatchXmlItemBody } from '../schemas/xml.schemas';
import { parseNfeXml } from './nfe-xml-parser.service';
import { carregarContextoMatching } from './xml-matching-contexto';
import { autoVincularPedidoItens, sugerirVinculoItem } from './xml-matching.service';
import { recalcularVinculosPedido, validarPedidoParaXml } from './xml-pedido-vinculo.service';
import { carregarXmlDetalhe } from './xml-query.service';

export async function importarXml(params: {
  empresaId: string;
  usuarioId: string;
  buffer: Buffer;
  pedidoId?: string;
}) {
  await assertEmpresaAtiva(params.empresaId);
  const nfe = parseNfeXml(params.buffer);

  const duplicado = await prisma.xmlImportacao.findUnique({
    where: { chaveAcesso: nfe.chaveAcesso },
    select: { id: true, numeroNf: true, status: true },
  });
  if (duplicado) {
    throw new AppError(
      409,
      `A NF-e nº ${duplicado.numeroNf} (chave ${nfe.chaveAcesso}) já foi importada anteriormente.`,
      'XML_DUPLICADO',
      {
        xmlImportacaoId: duplicado.id,
        numeroNf: duplicado.numeroNf,
        status: duplicado.status,
      },
    );
  }

  const resultado = await prisma.$transaction(async (tx) => {
    let fornecedor = await tx.pessoa.findUnique({
      where: { documento: nfe.emitente.documento },
      select: { id: true },
    });

    let fornecedorCriadoAutomaticamente = false;
    if (!fornecedor) {
      fornecedor = await tx.pessoa.create({
        data: {
          tipo: nfe.emitente.tipo === 'PJ' ? TipoPessoa.PJ : TipoPessoa.PF,
          papel: PapelPessoa.FORNECEDOR,
          documento: nfe.emitente.documento,
          razaoSocial: nfe.emitente.razaoSocial,
          nomeFantasia: nfe.emitente.nomeFantasia,
          telefone: nfe.emitente.telefone,
          cep: nfe.emitente.cep,
          logradouro: nfe.emitente.logradouro,
          numero: nfe.emitente.numero,
          complemento: nfe.emitente.complemento,
          bairro: nfe.emitente.bairro,
          cidade: nfe.emitente.cidade,
          uf: nfe.emitente.uf,
          ativo: true,
        },
        select: { id: true },
      });
      fornecedorCriadoAutomaticamente = true;
    }

    const pedidoValidado = params.pedidoId
      ? await validarPedidoParaXml(tx, {
          pedidoId: params.pedidoId,
          empresaId: params.empresaId,
          fornecedorId: fornecedor.id,
        })
      : null;

    const ctx = await carregarContextoMatching(tx, fornecedor.id, nfe.itens);

    const itensPreparados = nfe.itens.map((item) => {
      const match = sugerirVinculoItem(item, ctx);
      const fator = match.fatorConversao > 0 ? match.fatorConversao : 1;
      return {
        ...item,
        produtoId: match.produtoId,
        fatorConversao: fator,
        quantidadeConvertida: round4(item.qCom * fator),
      };
    });

    const vinculosPedido = pedidoValidado
      ? autoVincularPedidoItens(
          itensPreparados.map((item) => ({
            chave: String(item.numeroItemXml),
            produtoId: item.produtoId,
            quantidadeConvertida: item.quantidadeConvertida,
          })),
          pedidoValidado.itens,
        )
      : new Map<string, string | null>();

    const created = await tx.xmlImportacao.create({
      data: {
        empresaId: params.empresaId,
        pedidoId: pedidoValidado?.id ?? null,
        fornecedorId: fornecedor.id,
        chaveAcesso: nfe.chaveAcesso,
        numeroNf: nfe.numeroNf,
        serie: nfe.serie,
        dataEmissao: nfe.dataEmissao,
        valorTotal: nfe.valorTotal,
        status: StatusXmlImportacao.PENDENTE_CONFERENCIA,
        importadoPorId: params.usuarioId,
        itens: {
          create: itensPreparados.map((item) => ({
            numeroItemXml: item.numeroItemXml,
            cProd: item.cProd,
            cEan: item.cEan,
            xProd: item.xProd,
            uCom: item.uCom,
            qCom: item.qCom,
            vUnCom: item.vUnCom,
            vProd: item.vProd,
            produtoId: item.produtoId,
            pedidoItemId: vinculosPedido.get(String(item.numeroItemXml)) ?? null,
            fatorConversao: item.fatorConversao,
            quantidadeConvertida: item.quantidadeConvertida,
          })),
        },
      },
      select: { id: true },
    });

    return { xmlId: created.id, fornecedorCriadoAutomaticamente };
  });

  const xml = await carregarXmlDetalhe(resultado.xmlId, params.empresaId);
  return {
    xml,
    fornecedorCriadoAutomaticamente: resultado.fornecedorCriadoAutomaticamente,
  };
}

export async function vincularPedidoXml(
  xmlId: string,
  empresaId: string | undefined,
  pedidoId: string | null,
) {
  await prisma.$transaction(async (tx) => {
    const xml = await tx.xmlImportacao.findFirst({
      where: { id: xmlId, ...(empresaId ? { empresaId } : {}) },
      select: { id: true, empresaId: true, fornecedorId: true, status: true },
    });
    if (!xml) throw new AppError(404, 'NF-e importada não encontrada.', 'NOT_FOUND');
    if (xml.status !== StatusXmlImportacao.PENDENTE_CONFERENCIA) {
      throw new AppError(409, 'Não é possível alterar o pedido de uma NF-e já conferida.', 'XML_JA_CONFERIDO');
    }

    const pedidoValidado = pedidoId
      ? await validarPedidoParaXml(tx, {
          pedidoId,
          empresaId: xml.empresaId,
          fornecedorId: xml.fornecedorId,
        })
      : null;

    await tx.xmlImportacao.update({
      where: { id: xml.id },
      data: { pedidoId: pedidoValidado?.id ?? null },
    });

    await recalcularVinculosPedido(tx, xml.id, pedidoValidado?.itens ?? null);
  });

  return carregarXmlDetalhe(xmlId, empresaId);
}

export async function atualizarItemXml(
  xmlId: string,
  itemId: string,
  empresaId: string | undefined,
  body: PatchXmlItemBody,
) {
  const xml = await prisma.xmlImportacao.findFirst({
    where: { id: xmlId, ...(empresaId ? { empresaId } : {}) },
    select: { id: true, pedidoId: true, status: true },
  });
  if (!xml) throw new AppError(404, 'NF-e importada não encontrada.', 'NOT_FOUND');
  if (xml.status !== StatusXmlImportacao.PENDENTE_CONFERENCIA) {
    throw new AppError(409, 'Não é possível editar itens de uma NF-e já conferida.', 'XML_JA_CONFERIDO');
  }

  const item = await prisma.xmlImportacaoItem.findFirst({
    where: { id: itemId, xmlImportacaoId: xml.id },
    select: { id: true, qCom: true, fatorConversao: true, pedidoItemId: true },
  });
  if (!item) throw new AppError(404, 'Item da NF-e não encontrado.', 'NOT_FOUND');

  if (body.produtoId) {
    const produto = await prisma.produto.findUnique({
      where: { id: body.produtoId },
      select: { id: true },
    });
    if (!produto) throw new AppError(404, 'Produto não encontrado.', 'PRODUTO_NOT_FOUND');
  }

  let nextPedidoItemId =
    body.pedidoItemId !== undefined ? body.pedidoItemId : item.pedidoItemId;
  if (!body.produtoId) {
    nextPedidoItemId = null;
  } else if (nextPedidoItemId) {
    if (!xml.pedidoId) {
      throw new AppError(400, 'Esta NF-e não possui pedido vinculado.', 'PEDIDO_NAO_VINCULADO');
    }
    const pedidoItem = await prisma.pedidoItem.findFirst({
      where: { id: nextPedidoItemId, pedidoId: xml.pedidoId },
      select: { id: true },
    });
    if (!pedidoItem) {
      throw new AppError(400, 'Item do pedido informado não pertence ao pedido vinculado.', 'PEDIDO_ITEM_INVALIDO');
    }
  }

  const qCom = decimalToNumber(item.qCom) ?? 0;
  const fator = body.fatorConversao ?? (decimalToNumber(item.fatorConversao) || 1);
  const quantidadeConvertida = round4(qCom * fator);

  await prisma.xmlImportacaoItem.update({
    where: { id: item.id },
    data: {
      produtoId: body.produtoId,
      pedidoItemId: nextPedidoItemId,
      fatorConversao: fator,
      quantidadeConvertida,
    },
  });

  return carregarXmlDetalhe(xml.id, empresaId);
}

export async function excluirXml(xmlId: string, empresaId: string | undefined) {
  const xml = await prisma.xmlImportacao.findFirst({
    where: { id: xmlId, ...(empresaId ? { empresaId } : {}) },
    select: { id: true, status: true },
  });
  if (!xml) throw new AppError(404, 'NF-e importada não encontrada.', 'NOT_FOUND');
  if (xml.status !== StatusXmlImportacao.PENDENTE_CONFERENCIA) {
    throw new AppError(409, 'Somente NF-e pendentes de conferência podem ser excluídas.', 'XML_JA_CONFERIDO');
  }

  await prisma.xmlImportacao.delete({ where: { id: xml.id } });
  return { deleted: true, id: xml.id };
}
