import { StatusListaCompra, StatusPedido, StatusPedidoItem } from '@prisma/client';
import { AppError } from '../lib/errors';
import { round4 } from '../lib/numeros';

export type AcaoSaldo = 'DEVOLVER_LISTA' | 'AGUARDAR_NF' | 'ENCERRAR';

export interface DecisaoItemXml {
  xmlItemId: string;
  produtoId: string | null;
  ignorar?: boolean;
  pedidoItemId?: string | null;
  fatorConversao: number;
}

export interface DecisaoSaldo {
  pedidoItemId: string;
  acao: AcaoSaldo;
}

export interface ItemXmlConferencia {
  id: string;
  numeroItemXml: number;
  cProd: string;
  qCom: number;
  vUnCom: number;
}

export interface ListaItemOrigem {
  id: string;
  empresaId: string;
  produtoId: string | null;
  codigoLivre: string | null;
  marcaLivre: string | null;
  descricaoLivre: string | null;
  aplicacaoLivre: string | null;
  urgente: boolean;
  observacao: string | null;
  status: StatusListaCompra;
}

export interface PedidoItemConferencia {
  id: string;
  produtoId: string | null;
  descricaoSnapshot: string;
  quantidadePedida: number;
  quantidadeRecebida: number;
  status: StatusPedidoItem;
  listaCompraItens: ListaItemOrigem[];
}

export interface PlanoConferenciaInput {
  empresaId: string;
  usuarioId: string;
  fornecedorId: string;
  dataEmissao: Date;
  agora: Date;
  itensXml: ItemXmlConferencia[];
  decisoes: DecisaoItemXml[];
  pedidoItens: PedidoItemConferencia[] | null;
  decisoesSaldo: DecisaoSaldo[];
}

export interface PlanoConferencia {
  itensXml: Array<{
    id: string;
    produtoId: string | null;
    pedidoItemId: string | null;
    fatorConversao: number;
    quantidadeConvertida: number;
  }>;
  produtoFornecedor: Array<{
    produtoId: string;
    codigoFornecedor: string;
    fatorConversao: number;
    dataUltimaCompra: Date;
    dataUltimaEntrada: Date;
    ultimoValorCompra: number;
  }>;
  pedidoItens: Array<{
    id: string;
    quantidadeRecebida: number;
    status: StatusPedidoItem;
    produtoId?: string;
  }>;
  listaStatus: Array<{ id: string; status: StatusListaCompra }>;
  listaNovos: Array<{
    empresaId: string;
    produtoId: string | null;
    codigoLivre: string | null;
    marcaLivre: string | null;
    descricaoLivre: string | null;
    aplicacaoLivre: string | null;
    quantidade: number;
    urgente: boolean;
    observacao: string | null;
    status: StatusListaCompra;
    criadoPorId: string;
    origemPedidoItemId: string;
  }>;
  pedidoStatus: StatusPedido | null;
  resumo: { itensRecebidos: number; itensDevolvidosLista: number; itensAguardando: number; itensEncerrados: number; itensIgnorados: number };
}

const STATUS_ABERTOS: StatusPedidoItem[] = [StatusPedidoItem.PENDENTE, StatusPedidoItem.PARCIAL];

/** Status final do pedido a partir do status/quantidade de cada item. */
export function resolverStatusPedido(
  itens: Array<{ status: StatusPedidoItem; quantidadeRecebida: number }>,
): StatusPedido {
  const algumAberto = itens.some((i) => STATUS_ABERTOS.includes(i.status));
  if (!algumAberto) return StatusPedido.CONCLUIDO;
  return itens.every((i) => i.quantidadeRecebida === 0) ? StatusPedido.ABERTO : StatusPedido.PARCIAL;
}

function validarDecisoes(itensXml: ItemXmlConferencia[], decisoes: DecisaoItemXml[]) {
  const porId = new Map(decisoes.map((d) => [d.xmlItemId, d]));
  const idsXml = new Set(itensXml.map((i) => i.id));
  if (decisoes.some((d) => !idsXml.has(d.xmlItemId))) {
    throw new AppError(400, 'A conferência contém itens que não pertencem a esta NF-e.', 'XML_ITEM_INVALIDO');
  }
  const pendentes = itensXml.filter((item) => {
    const d = porId.get(item.id);
    return !d || (!d.ignorar && !d.produtoId);
  });
  if (pendentes.length > 0) {
    const nums = pendentes.map((i) => `#${i.numeroItemXml}`).join(', ');
    throw new AppError(400, `Vincule um produto ou marque como ignorado os itens: ${nums}.`, 'XML_ITENS_PENDENTES', {
      itensPendentes: pendentes.map((i) => i.id),
    });
  }
  return porId;
}

export function planejarConferencia(input: PlanoConferenciaInput): PlanoConferencia {
  const decisoesPorId = validarDecisoes(input.itensXml, input.decisoes);
  const pedidoItensMap = new Map((input.pedidoItens ?? []).map((p) => [p.id, p]));
  const plano: PlanoConferencia = {
    itensXml: [], produtoFornecedor: [], pedidoItens: [], listaStatus: [], listaNovos: [], pedidoStatus: null,
    resumo: { itensRecebidos: 0, itensDevolvidosLista: 0, itensAguardando: 0, itensEncerrados: 0, itensIgnorados: 0 },
  };
  const recebidoPorPedidoItem = new Map<string, number>();
  const produtoPorPedidoItem = new Map<string, string>();
  const vinculosPorCodigo = new Map<string, PlanoConferencia['produtoFornecedor'][number]>();

  for (const item of input.itensXml) {
    const decisao = decisoesPorId.get(item.id);
    if (!decisao || decisao.ignorar || !decisao.produtoId) {
      plano.resumo.itensIgnorados += 1;
      plano.itensXml.push({ id: item.id, produtoId: null, pedidoItemId: null, fatorConversao: 1, quantidadeConvertida: item.qCom });
      continue;
    }
    if (!(decisao.fatorConversao > 0)) {
      throw new AppError(400, `Fator de conversão inválido no item #${item.numeroItemXml}.`, 'FATOR_INVALIDO');
    }
    const pedidoItemId = decisao.pedidoItemId ?? null;
    if (pedidoItemId && !pedidoItensMap.has(pedidoItemId)) {
      throw new AppError(400, `O item #${item.numeroItemXml} aponta para um item que não pertence ao pedido vinculado.`, 'PEDIDO_ITEM_INVALIDO');
    }
    const quantidadeConvertida = round4(item.qCom * decisao.fatorConversao);
    plano.itensXml.push({ id: item.id, produtoId: decisao.produtoId, pedidoItemId, fatorConversao: decisao.fatorConversao, quantidadeConvertida });
    vinculosPorCodigo.set(item.cProd, {
      produtoId: decisao.produtoId,
      codigoFornecedor: item.cProd,
      fatorConversao: decisao.fatorConversao,
      dataUltimaCompra: input.dataEmissao,
      dataUltimaEntrada: input.agora,
      ultimoValorCompra: round4(item.vUnCom / decisao.fatorConversao),
    });
    if (pedidoItemId) {
      recebidoPorPedidoItem.set(pedidoItemId, round4((recebidoPorPedidoItem.get(pedidoItemId) ?? 0) + quantidadeConvertida));
      if (!produtoPorPedidoItem.has(pedidoItemId)) produtoPorPedidoItem.set(pedidoItemId, decisao.produtoId);
    }
  }
  plano.produtoFornecedor = Array.from(vinculosPorCodigo.values());

  if (!input.pedidoItens) return plano;

  const acaoPorItem = new Map(input.decisoesSaldo.map((d) => [d.pedidoItemId, d.acao]));
  const statusFinais: Array<{ status: StatusPedidoItem; quantidadeRecebida: number }> = [];

  for (const pi of input.pedidoItens) {
    const recebidoAgora = recebidoPorPedidoItem.get(pi.id) ?? 0;
    const novaRecebida = round4(pi.quantidadeRecebida + recebidoAgora);
    const novoProdutoId = pi.produtoId === null ? produtoPorPedidoItem.get(pi.id) : undefined;
    const listaAtivos = pi.listaCompraItens.filter((l) => l.status === StatusListaCompra.EM_PEDIDO);
    let status = pi.status;

    if (STATUS_ABERTOS.includes(pi.status)) {
      const saldo = round4(pi.quantidadePedida - novaRecebida);
      if (saldo <= 0) {
        status = StatusPedidoItem.RECEBIDO;
        plano.resumo.itensRecebidos += 1;
        listaAtivos.forEach((l) => plano.listaStatus.push({ id: l.id, status: StatusListaCompra.CONCLUIDO }));
      } else {
        const acao = acaoPorItem.get(pi.id) ?? 'DEVOLVER_LISTA';
        if (acao === 'DEVOLVER_LISTA') {
          status = StatusPedidoItem.DEVOLVIDO_LISTA;
          plano.resumo.itensDevolvidosLista += 1;
          const origem = pi.listaCompraItens[0] ?? null;
          const produtoId = novoProdutoId ?? pi.produtoId ?? origem?.produtoId ?? null;
          plano.listaNovos.push({
            empresaId: input.empresaId,
            produtoId,
            codigoLivre: produtoId ? null : (origem?.codigoLivre ?? null),
            marcaLivre: produtoId ? null : (origem?.marcaLivre ?? null),
            descricaoLivre: produtoId ? null : (origem?.descricaoLivre ?? pi.descricaoSnapshot),
            aplicacaoLivre: produtoId ? null : (origem?.aplicacaoLivre ?? null),
            quantidade: saldo,
            urgente: origem?.urgente ?? false,
            observacao: origem?.observacao ?? null,
            status: StatusListaCompra.A_COMPRAR,
            criadoPorId: input.usuarioId,
            origemPedidoItemId: pi.id,
          });
          listaAtivos.forEach((l) => plano.listaStatus.push({ id: l.id, status: StatusListaCompra.CONCLUIDO }));
        } else if (acao === 'AGUARDAR_NF') {
          status = novaRecebida > 0 ? StatusPedidoItem.PARCIAL : StatusPedidoItem.PENDENTE;
          plano.resumo.itensAguardando += 1;
        } else {
          const recebeuAlgo = novaRecebida > 0;
          status = recebeuAlgo ? StatusPedidoItem.RECEBIDO : StatusPedidoItem.CANCELADO;
          plano.resumo.itensEncerrados += 1;
          const listaStatus = recebeuAlgo ? StatusListaCompra.CONCLUIDO : StatusListaCompra.CANCELADO;
          listaAtivos.forEach((l) => plano.listaStatus.push({ id: l.id, status: listaStatus }));
        }
      }
    }

    statusFinais.push({ status, quantidadeRecebida: novaRecebida });
    if (status !== pi.status || recebidoAgora > 0 || novoProdutoId) {
      plano.pedidoItens.push({ id: pi.id, quantidadeRecebida: novaRecebida, status, ...(novoProdutoId ? { produtoId: novoProdutoId } : {}) });
    }
  }

  plano.pedidoStatus = resolverStatusPedido(statusFinais);
  return plano;
}
