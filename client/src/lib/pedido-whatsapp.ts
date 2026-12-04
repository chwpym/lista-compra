import type { PedidoDetalhe } from '../types/pedidos';
import { formatCurrencyBr, formatDateTimeBr, formatDecimalBr } from './formatters';

export function buildPedidoWhatsappText(pedido: PedidoDetalhe): string {
  const fornecedorNome =
    pedido.fornecedor.nomeFantasia || pedido.fornecedor.razaoSocial;
  const lines: string[] = [
    `*PEDIDO DE COMPRA #${pedido.numero}*`,
    `Empresa: ${pedido.empresa.razaoSocial}`,
    `Fornecedor: ${fornecedorNome}`,
    `Data: ${formatDateTimeBr(pedido.createdAt)}`,
  ];

  if (pedido.observacao) {
    lines.push(`Obs.: ${pedido.observacao}`);
  }

  lines.push('', '*Itens:*');

  pedido.itens.forEach((item, index) => {
    const qtd = formatDecimalBr(item.quantidadePedida, 3);
    const un = item.produto?.unidade ?? 'UN';
    const codForn = item.vinculoFornecedor?.codigoFornecedor
      ? ` [Cód. Forn: ${item.vinculoFornecedor.codigoFornecedor}]`
      : '';
    const vlr =
      item.valorUnitario !== null && item.valorUnitario > 0
        ? ` — ${formatCurrencyBr(item.valorUnitario)}`
        : '';
    lines.push(`${index + 1}. ${qtd} ${un} x ${item.descricaoSnapshot}${codForn}${vlr}`);
  });

  if (
    pedido.resumo.valorTotalEstimado !== null &&
    pedido.resumo.valorTotalEstimado > 0
  ) {
    lines.push('', `*Total estimado:* ${formatCurrencyBr(pedido.resumo.valorTotalEstimado)}`);
  }

  return lines.join('\n');
}
