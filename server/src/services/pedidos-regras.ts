import {
  Prisma,
  StatusListaCompra,
  StatusPedido,
  StatusPedidoItem,
} from '@prisma/client';
import { decimalToNumber, normalizeOptionalString } from '../lib/documento';
import { AppError } from '../lib/errors';

export interface SnapshotInput {
  produto?: {
    marca?: string | null;
    descricao: string;
    codigoErp?: string | null;
    codigoFabricante?: string | null;
  } | null;
  marcaLivre?: string | null;
  descricaoLivre?: string | null;
  codigoLivre?: string | null;
  marca?: string | null;
  descricao?: string | null;
  codigo?: string | null;
}

export function buildDescricaoSnapshot(input: SnapshotInput): string {
  if (input.produto) {
    const marca = normalizeOptionalString(input.produto.marca);
    const descricao = input.produto.descricao.trim();
    const codigo =
      normalizeOptionalString(input.produto.codigoErp) ??
      normalizeOptionalString(input.produto.codigoFabricante);

    const base = marca ? `[${marca}] ${descricao}` : descricao;
    if (codigo && descricao.toUpperCase() !== codigo.toUpperCase()) {
      return `${base} (${codigo})`;
    }
    return base;
  }

  const marca = normalizeOptionalString(input.marcaLivre ?? input.marca);
  const codigo = normalizeOptionalString(input.codigoLivre ?? input.codigo);
  const descricao =
    normalizeOptionalString(input.descricaoLivre ?? input.descricao) ??
    codigo ??
    'Item avulso';

  const base = marca ? `[${marca}] ${descricao}` : descricao;
  if (codigo && descricao.toUpperCase() !== codigo.toUpperCase()) {
    return `${base} (${codigo})`;
  }
  return base;
}

export interface ListaItemValidacao {
  id: string;
  empresaId: string;
  status: StatusListaCompra;
}

export function validateListaItensParaPedido(params: {
  requestedIds: string[];
  foundItems: ListaItemValidacao[];
  empresaId: string;
}): void {
  const uniqueRequestedIds = Array.from(new Set(params.requestedIds));
  const byId = new Map(params.foundItems.map((item) => [item.id, item]));

  for (const id of uniqueRequestedIds) {
    const item = byId.get(id);
    if (!item) {
      throw new AppError(
        409,
        'Um ou mais itens selecionados não foram encontrados na lista de compras.',
        'LISTA_ITEM_NAO_ENCONTRADO',
      );
    }

    if (item.empresaId !== params.empresaId) {
      throw new AppError(
        409,
        'Um ou mais itens selecionados pertencem a outra empresa.',
        'LISTA_ITEM_EMPRESA_INVALIDA',
      );
    }

    if (item.status !== StatusListaCompra.A_COMPRAR) {
      throw new AppError(
        409,
        'Um ou mais itens selecionados já foram incluídos em outro pedido ou cancelados. Atualize a lista.',
        'LISTA_ITEM_CONFLITO',
      );
    }
  }
}

export interface PedidoStatusValidacao {
  status: StatusPedido;
  itens: Array<{
    quantidadeRecebida: Prisma.Decimal | number;
  }>;
}

export function assertPedidoPodeSerCancelado(pedido: PedidoStatusValidacao): void {
  if (pedido.status !== StatusPedido.ABERTO) {
    throw new AppError(
      409,
      'Somente pedidos com status ABERTO podem ser cancelados.',
      'PEDIDO_NAO_CANCELAVEL',
    );
  }

  const possuiRecebimento = pedido.itens.some(
    (item) => (decimalToNumber(item.quantidadeRecebida) ?? 0) > 0,
  );

  if (possuiRecebimento) {
    throw new AppError(
      409,
      'Este pedido já possui quantidades recebidas e não pode ser cancelado.',
      'PEDIDO_COM_RECEBIMENTO',
    );
  }
}

export function assertPedidoPermiteEditarItens(pedido: PedidoStatusValidacao): void {
  if (pedido.status !== StatusPedido.ABERTO) {
    throw new AppError(
      409,
      'Somente pedidos com status ABERTO permitem alterar itens.',
      'PEDIDO_NAO_EDITAVEL',
    );
  }

  const possuiRecebimento = pedido.itens.some(
    (item) => (decimalToNumber(item.quantidadeRecebida) ?? 0) > 0,
  );

  if (possuiRecebimento) {
    throw new AppError(
      409,
      'Este pedido já possui quantidades recebidas e não permite alterar itens.',
      'PEDIDO_COM_RECEBIMENTO',
    );
  }
}

export interface PedidoResumo {
  totalItens: number;
  itensRecebidosCompletos: number;
  totalQuantidadePedida: number;
  totalQuantidadeRecebida: number;
  percentualRecebido: number;
  valorTotalEstimado: number | null;
}

export function calcularResumoPedido(
  itens: Array<{
    quantidadePedida: Prisma.Decimal | number;
    quantidadeRecebida: Prisma.Decimal | number;
    valorUnitario?: Prisma.Decimal | number | null;
    status?: StatusPedidoItem;
  }>,
): PedidoResumo {
  let totalQuantidadePedida = 0;
  let totalQuantidadeRecebida = 0;
  let itensRecebidosCompletos = 0;
  let somaValorEstimado = 0;
  let possuiValorUnitario = false;

  for (const item of itens) {
    const pedida = decimalToNumber(item.quantidadePedida) ?? 0;
    const recebida = decimalToNumber(item.quantidadeRecebida) ?? 0;
    const valorUnitario = decimalToNumber(item.valorUnitario);

    totalQuantidadePedida += pedida;
    totalQuantidadeRecebida += recebida;

    if (
      item.status === StatusPedidoItem.RECEBIDO ||
      (pedida > 0 && recebida >= pedida)
    ) {
      itensRecebidosCompletos += 1;
    }

    if (valorUnitario !== null) {
      possuiValorUnitario = true;
      somaValorEstimado += pedida * valorUnitario;
    }
  }

  const percentualRecebido =
    totalQuantidadePedida > 0
      ? Math.min(100, Math.round((totalQuantidadeRecebida / totalQuantidadePedida) * 100))
      : 0;

  return {
    totalItens: itens.length,
    itensRecebidosCompletos,
    totalQuantidadePedida: Number(totalQuantidadePedida.toFixed(4)),
    totalQuantidadeRecebida: Number(totalQuantidadeRecebida.toFixed(4)),
    percentualRecebido,
    valorTotalEstimado: possuiValorUnitario
      ? Number(somaValorEstimado.toFixed(2))
      : null,
  };
}
