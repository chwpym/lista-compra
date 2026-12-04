import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  StatusListaCompra,
  StatusPedido,
  StatusPedidoItem,
  StatusXmlImportacao,
} from '@prisma/client';
import { AppError } from '../lib/errors';
import { executarConferenciaTx } from './xml-conferencia.service';
import type { ConferenciaTxClient, XmlConferenciaRecord } from './xml-conferencia-tx.types';

type PedidoItemRec = NonNullable<XmlConferenciaRecord['pedido']>['itens'][number];

function listaOrigem(id: string, produtoId: string | null, extra: Partial<PedidoItemRec['listaCompraItens'][number]> = {}) {
  return {
    id, empresaId: 'emp-1', produtoId, codigoLivre: null, marcaLivre: null, descricaoLivre: null,
    aplicacaoLivre: null, urgente: false, observacao: null, status: StatusListaCompra.EM_PEDIDO, ...extra,
  };
}

function pedidoItem(id: string, produtoId: string | null, pedida: number, recebida = 0, lista = [listaOrigem(`lista-${id}`, produtoId)]): PedidoItemRec {
  return {
    id, produtoId, descricaoSnapshot: `Item ${id}`, quantidadePedida: pedida, quantidadeRecebida: recebida,
    status: recebida > 0 ? StatusPedidoItem.PARCIAL : StatusPedidoItem.PENDENTE, listaCompraItens: lista,
  };
}

function buildXml(pedidoItens: PedidoItemRec[] | null, status: StatusXmlImportacao = StatusXmlImportacao.PENDENTE_CONFERENCIA): XmlConferenciaRecord {
  return {
    id: 'xml-1', empresaId: 'emp-1', fornecedorId: 'forn-1', dataEmissao: new Date('2026-11-30T13:00:00Z'), status,
    itens: [
      { id: 'xi-1', numeroItemXml: 1, cProd: '0986B00021', qCom: 2, vUnCom: 120 },
      { id: 'xi-2', numeroItemXml: 2, cProd: 'BRINDE', qCom: 1, vUnCom: 0 },
    ],
    pedido: pedidoItens ? { id: 'ped-1', status: StatusPedido.ABERTO, itens: pedidoItens } : null,
  };
}

function createMockTx(xml: XmlConferenciaRecord, claimCount = 1) {
  const calls = {
    claims: 0,
    xmlItens: [] as unknown[],
    upserts: [] as Array<Parameters<ConferenciaTxClient['produtoFornecedor']['upsert']>[0]>,
    pedidoItens: [] as Array<Parameters<ConferenciaTxClient['pedidoItem']['update']>[0]>,
    listaUpdates: [] as Array<Parameters<ConferenciaTxClient['listaCompraItem']['updateMany']>[0]>,
    listaCreates: [] as Array<Parameters<ConferenciaTxClient['listaCompraItem']['create']>[0]['data']>,
    pedidoStatus: [] as StatusPedido[],
  };
  const tx: ConferenciaTxClient = {
    xmlImportacao: {
      async findFirst() { return xml; },
      async updateMany() { calls.claims += 1; return { count: claimCount }; },
    },
    xmlImportacaoItem: { async update(args) { calls.xmlItens.push(args); return { id: args.where.id }; } },
    produto: { async findMany(args) { return args.where.id.in.map((id) => ({ id })); } },
    produtoFornecedor: { async upsert(args) { calls.upserts.push(args); return { id: 'pf' }; } },
    pedidoItem: { async update(args) { calls.pedidoItens.push(args); return { id: args.where.id }; } },
    listaCompraItem: {
      async updateMany(args) { calls.listaUpdates.push(args); return { count: args.where.id.in.length }; },
      async create(args) { calls.listaCreates.push(args.data); return { id: 'novo' }; },
    },
    pedido: { async update(args) { calls.pedidoStatus.push(args.data.status); return { id: args.where.id }; } },
  };
  return { tx, calls };
}

const agora = new Date('2026-12-04T15:00:00Z');
const base = { xmlId: 'xml-1', empresaId: 'emp-1', usuarioId: 'user-1', agora };
const decisoes = (pedidoItemId: string | null, fator = 1) => [
  { xmlItemId: 'xi-1', produtoId: 'prod-1', pedidoItemId, fatorConversao: fator },
  { xmlItemId: 'xi-2', produtoId: null, ignorar: true, fatorConversao: 1 },
];

describe('xml-conferencia.service (transação de conferência)', () => {
  it('faz upsert em ProdutoFornecedor com fator de conversão e valor unitário convertido', async () => {
    const { tx, calls } = createMockTx(buildXml(null));
    const r = await executarConferenciaTx(tx, { ...base, itens: decisoes(null, 12), decisoesSaldo: [] });

    assert.equal(r.fornecedoresAtualizados, 1);
    assert.equal(r.itensIgnorados, 1);
    assert.equal(r.pedidoStatus, null);
    assert.deepEqual(calls.upserts[0].where, { fornecedorId_codigoFornecedor: { fornecedorId: 'forn-1', codigoFornecedor: '0986B00021' } });
    assert.equal(calls.upserts[0].update.fatorConversao, 12);
    assert.equal(calls.upserts[0].update.ultimoValorCompra, 10);
    assert.equal(calls.upserts[0].update.dataUltimaEntrada, agora);
    assert.equal(calls.upserts[0].update.dataUltimaCompra.toISOString(), '2026-11-30T13:00:00.000Z');
    assert.deepEqual(calls.xmlItens[0], {
      where: { id: 'xi-1' }, select: { id: true },
      data: { produtoId: 'prod-1', pedidoItemId: null, fatorConversao: 12, quantidadeConvertida: 24 },
    });
  });

  it('recebimento total: item RECEBIDO, lista CONCLUIDO e pedido CONCLUIDO', async () => {
    const { tx, calls } = createMockTx(buildXml([pedidoItem('pi-1', 'prod-1', 24)]));
    const r = await executarConferenciaTx(tx, { ...base, itens: decisoes('pi-1', 12), decisoesSaldo: [] });

    assert.equal(r.itensRecebidos, 1);
    assert.equal(r.pedidoStatus, StatusPedido.CONCLUIDO);
    assert.deepEqual(calls.pedidoItens[0].data, { quantidadeRecebida: 24, status: StatusPedidoItem.RECEBIDO });
    assert.deepEqual(calls.listaUpdates[0], { where: { id: { in: ['lista-pi-1'] } }, data: { status: StatusListaCompra.CONCLUIDO } });
    assert.deepEqual(calls.pedidoStatus, [StatusPedido.CONCLUIDO]);
  });

  it('parcial + DEVOLVER_LISTA (padrão): cria novo item da lista com origemPedidoItemId', async () => {
    const original = listaOrigem('lista-orig', 'prod-1', { urgente: true, observacao: 'Cliente aguardando' });
    const { tx, calls } = createMockTx(buildXml([pedidoItem('pi-1', 'prod-1', 5, 0, [original])]));
    const r = await executarConferenciaTx(tx, { ...base, itens: decisoes('pi-1', 1.5), decisoesSaldo: [] });

    assert.equal(r.itensDevolvidosLista, 1);
    assert.equal(r.pedidoStatus, StatusPedido.CONCLUIDO);
    assert.deepEqual(calls.pedidoItens[0].data, { quantidadeRecebida: 3, status: StatusPedidoItem.DEVOLVIDO_LISTA });
    assert.equal(calls.listaCreates.length, 1);
    assert.deepEqual(calls.listaCreates[0], {
      empresaId: 'emp-1', produtoId: 'prod-1', codigoLivre: null, marcaLivre: null, descricaoLivre: null,
      aplicacaoLivre: null, quantidade: 2, urgente: true, observacao: 'Cliente aguardando',
      status: StatusListaCompra.A_COMPRAR, criadoPorId: 'user-1', origemPedidoItemId: 'pi-1',
    });
    assert.deepEqual(calls.listaUpdates[0].data, { status: StatusListaCompra.CONCLUIDO });
  });

  it('parcial + AGUARDAR_NF: item PARCIAL, lista permanece EM_PEDIDO e pedido PARCIAL', async () => {
    const { tx, calls } = createMockTx(buildXml([pedidoItem('pi-1', 'prod-1', 5), pedidoItem('pi-2', 'prod-2', 4)]));
    const r = await executarConferenciaTx(tx, {
      ...base, itens: decisoes('pi-1'),
      decisoesSaldo: [{ pedidoItemId: 'pi-1', acao: 'AGUARDAR_NF' }, { pedidoItemId: 'pi-2', acao: 'AGUARDAR_NF' }],
    });

    assert.equal(r.itensAguardando, 2);
    assert.equal(r.pedidoStatus, StatusPedido.PARCIAL);
    assert.deepEqual(calls.pedidoItens.map((p) => p.data), [{ quantidadeRecebida: 2, status: StatusPedidoItem.PARCIAL }]);
    assert.equal(calls.listaUpdates.length, 0);
    assert.equal(calls.listaCreates.length, 0);
  });

  it('ENCERRAR: recebido parcial vira RECEBIDO; sem recebimento vira CANCELADO (lista CANCELADO)', async () => {
    const avulso = pedidoItem('pi-2', null, 4, 0, [listaOrigem('lista-av', null, { descricaoLivre: 'Peça avulsa' })]);
    const { tx, calls } = createMockTx(buildXml([pedidoItem('pi-1', null, 5), avulso]));
    const r = await executarConferenciaTx(tx, {
      ...base, itens: decisoes('pi-1'),
      decisoesSaldo: [{ pedidoItemId: 'pi-1', acao: 'ENCERRAR' }, { pedidoItemId: 'pi-2', acao: 'ENCERRAR' }],
    });

    assert.equal(r.itensEncerrados, 2);
    assert.equal(r.pedidoStatus, StatusPedido.CONCLUIDO);
    assert.deepEqual(calls.pedidoItens[0].data, { quantidadeRecebida: 2, status: StatusPedidoItem.RECEBIDO, produtoId: 'prod-1' });
    assert.deepEqual(calls.pedidoItens[1].data, { quantidadeRecebida: 0, status: StatusPedidoItem.CANCELADO });
    const statusLista = calls.listaUpdates.map((u) => [u.data.status, u.where.id.in]);
    assert.deepEqual(statusLista, [[StatusListaCompra.CONCLUIDO, ['lista-pi-1']], [StatusListaCompra.CANCELADO, ['lista-av']]]);
  });

  it('rejeita com 400 quando há itens sem produto e sem ignorar', async () => {
    const { tx } = createMockTx(buildXml(null));
    await assert.rejects(
      () => executarConferenciaTx(tx, { ...base, itens: [{ xmlItemId: 'xi-1', produtoId: null, fatorConversao: 1 }], decisoesSaldo: [] }),
      (err: unknown) => err instanceof AppError && err.statusCode === 400 && err.code === 'XML_ITENS_PENDENTES',
    );
  });

  it('rejeita com 409 quando a NF já foi conferida (concorrência)', async () => {
    const jaConferido = createMockTx(buildXml(null, StatusXmlImportacao.CONFERIDO));
    await assert.rejects(
      () => executarConferenciaTx(jaConferido.tx, { ...base, itens: decisoes(null), decisoesSaldo: [] }),
      (err: unknown) => err instanceof AppError && err.statusCode === 409,
    );
    const corrida = createMockTx(buildXml(null), 0);
    await assert.rejects(
      () => executarConferenciaTx(corrida.tx, { ...base, itens: decisoes(null), decisoesSaldo: [] }),
      (err: unknown) => err instanceof AppError && err.statusCode === 409 && err.code === 'XML_JA_CONFERIDO',
    );
    assert.equal(corrida.calls.upserts.length, 0);
  });
});
