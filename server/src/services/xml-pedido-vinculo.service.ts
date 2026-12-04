import { Prisma, StatusPedido } from '@prisma/client';
import { decimalToNumber } from '../lib/documento';
import { AppError } from '../lib/errors';
import { autoVincularPedidoItens } from './xml-matching.service';

const STATUS_RECEBIVEIS: StatusPedido[] = [StatusPedido.ABERTO, StatusPedido.PARCIAL];

export interface PedidoItemSaldoRef {
  id: string;
  produtoId: string | null;
  quantidadePedida: number;
  quantidadeRecebida: number;
}

/** Valida que o pedido pode receber a NF (mesma empresa, Aberto/Parcial e mesmo fornecedor). */
export async function validarPedidoParaXml(
  client: Prisma.TransactionClient,
  params: { pedidoId: string; empresaId: string; fornecedorId: string | null },
): Promise<{ id: string; numero: number; itens: PedidoItemSaldoRef[] }> {
  const pedido = await client.pedido.findFirst({
    where: { id: params.pedidoId, empresaId: params.empresaId },
    select: {
      id: true,
      numero: true,
      status: true,
      fornecedorId: true,
      fornecedor: { select: { razaoSocial: true, nomeFantasia: true } },
      itens: { select: { id: true, produtoId: true, quantidadePedida: true, quantidadeRecebida: true }, orderBy: { createdAt: 'asc' } },
    },
  });
  if (!pedido) {
    throw new AppError(400, 'Pedido não encontrado nesta empresa.', 'PEDIDO_NOT_FOUND');
  }
  if (!STATUS_RECEBIVEIS.includes(pedido.status)) {
    throw new AppError(409, `O pedido #${pedido.numero} não está Aberto/Parcial e não pode receber NF-e.`, 'PEDIDO_NAO_RECEBIVEL');
  }
  if (pedido.fornecedorId !== params.fornecedorId) {
    const nome = pedido.fornecedor.nomeFantasia || pedido.fornecedor.razaoSocial;
    throw new AppError(
      409,
      `O pedido #${pedido.numero} é do fornecedor ${nome}, diferente do emitente desta NF-e.`,
      'PEDIDO_FORNECEDOR_DIVERGENTE',
    );
  }
  return {
    id: pedido.id,
    numero: pedido.numero,
    itens: pedido.itens.map((i) => ({
      id: i.id,
      produtoId: i.produtoId,
      quantidadePedida: decimalToNumber(i.quantidadePedida) ?? 0,
      quantidadeRecebida: decimalToNumber(i.quantidadeRecebida) ?? 0,
    })),
  };
}

/** Recalcula o `pedidoItemId` de todos os itens do XML (ou limpa, quando sem pedido). */
export async function recalcularVinculosPedido(
  tx: Prisma.TransactionClient,
  xmlId: string,
  pedidoItens: PedidoItemSaldoRef[] | null,
): Promise<void> {
  if (!pedidoItens) {
    await tx.xmlImportacaoItem.updateMany({ where: { xmlImportacaoId: xmlId }, data: { pedidoItemId: null } });
    return;
  }

  const itens = await tx.xmlImportacaoItem.findMany({
    where: { xmlImportacaoId: xmlId },
    select: { id: true, produtoId: true, quantidadeConvertida: true },
    orderBy: { numeroItemXml: 'asc' },
  });
  const vinculos = autoVincularPedidoItens(
    itens.map((i) => ({
      chave: i.id,
      produtoId: i.produtoId,
      quantidadeConvertida: decimalToNumber(i.quantidadeConvertida) ?? 0,
    })),
    pedidoItens,
  );
  for (const item of itens) {
    await tx.xmlImportacaoItem.update({
      where: { id: item.id },
      data: { pedidoItemId: vinculos.get(item.id) ?? null },
    });
  }
}
