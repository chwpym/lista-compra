import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  StatusListaCompra,
  StatusPedido,
  StatusPedidoItem,
} from '@prisma/client';
import { AppError } from '../lib/errors';
import {
  executarCancelamentoPedidoTx,
  executarGeracaoPedidoTx,
  type ListaCompraItemTxRecord,
  type PedidosTxClient,
} from './pedidos.service';

function createMockTx(options?: {
  listaItems?: ListaCompraItemTxRecord[];
  raceConditionOnUpdate?: boolean;
  existingPedido?: {
    id: string;
    status: StatusPedido;
    itens: Array<{
      id: string;
      quantidadeRecebida: number;
      listaCompraItens: Array<{ id: string }>;
    }>;
  } | null;
}) {
  const calls = {
    createdPedidos: [] as unknown[],
    createdPedidoItems: [] as unknown[],
    listaUpdates: [] as Array<{ where: unknown; data: unknown }>,
    pedidoStatusUpdates: [] as unknown[],
    pedidoItemStatusUpdates: [] as unknown[],
  };

  let itemSeq = 0;

  const tx: PedidosTxClient = {
    listaCompraItem: {
      async findMany() {
        return options?.listaItems ?? [];
      },
      async updateMany(args) {
        calls.listaUpdates.push({ where: args.where, data: args.data });
        if (options?.raceConditionOnUpdate) {
          return { count: 0 };
        }
        if (Array.isArray((args.where.id as { in?: string[] })?.in)) {
          return { count: ((args.where.id as { in: string[] }).in).length };
        }
        return { count: 1 };
      },
    },
    produto: {
      async findMany() {
        return [];
      },
    },
    pedido: {
      async create(args) {
        calls.createdPedidos.push(args.data);
        return { id: 'pedido-1' };
      },
      async findFirst() {
        return options?.existingPedido ?? null;
      },
      async update(args) {
        calls.pedidoStatusUpdates.push(args.data);
        return {};
      },
    },
    pedidoItem: {
      async create(args) {
        itemSeq += 1;
        calls.createdPedidoItems.push(args.data);
        return { id: `pedido-item-${itemSeq}` };
      },
      async updateMany(args) {
        calls.pedidoItemStatusUpdates.push(args.data);
        return { count: 1 };
      },
    },
  };

  return { tx, calls };
}

describe('pedidos.service (transações)', () => {
  describe('executarGeracaoPedidoTx', () => {
    it('cria pedido, snapshots e atualiza itens da lista para EM_PEDIDO', async () => {
      const { tx, calls } = createMockTx({
        listaItems: [
          {
            id: 'lista-1',
            empresaId: 'emp-1',
            produtoId: 'prod-1',
            codigoLivre: null,
            marcaLivre: null,
            descricaoLivre: null,
            quantidade: 2,
            status: StatusListaCompra.A_COMPRAR,
            produto: {
              id: 'prod-1',
              codigoErp: '5010',
              codigoFabricante: 'F5010',
              marca: 'BOSCH',
              descricao: 'Pastilha de Freio',
            },
          },
        ],
      });

      const pedidoId = await executarGeracaoPedidoTx(tx, {
        empresaId: 'emp-1',
        fornecedorId: 'forn-1',
        criadoPorId: 'user-1',
        observacao: 'Urgente balcão',
        itensLista: [{ listaItemId: 'lista-1', quantidadePedida: 3, valorUnitario: 120 }],
        itensExtras: [],
      });

      assert.equal(pedidoId, 'pedido-1');
      assert.equal(calls.createdPedidos.length, 1);
      assert.equal(calls.createdPedidoItems.length, 1);
      assert.deepEqual(calls.createdPedidoItems[0], {
        pedidoId: 'pedido-1',
        produtoId: 'prod-1',
        descricaoSnapshot: '[BOSCH] Pastilha de Freio (5010)',
        quantidadePedida: 3,
        quantidadeRecebida: 0,
        valorUnitario: 120,
        status: StatusPedidoItem.PENDENTE,
      });
      assert.deepEqual(calls.listaUpdates[0], {
        where: {
          id: 'lista-1',
          empresaId: 'emp-1',
          status: StatusListaCompra.A_COMPRAR,
        },
        data: {
          status: StatusListaCompra.EM_PEDIDO,
          pedidoItemId: 'pedido-item-1',
        },
      });
    });

    it('aborta com 409 em condição de corrida quando updateMany retorna count 0', async () => {
      const { tx } = createMockTx({
        raceConditionOnUpdate: true,
        listaItems: [
          {
            id: 'lista-1',
            empresaId: 'emp-1',
            produtoId: null,
            codigoLivre: 'X1',
            marcaLivre: 'MARCA',
            descricaoLivre: 'Peça Avulsa',
            quantidade: 1,
            status: StatusListaCompra.A_COMPRAR,
            produto: null,
          },
        ],
      });

      await assert.rejects(
        () =>
          executarGeracaoPedidoTx(tx, {
            empresaId: 'emp-1',
            fornecedorId: 'forn-1',
            criadoPorId: 'user-1',
            itensLista: [{ listaItemId: 'lista-1' }],
            itensExtras: [],
          }),
        (err: unknown) =>
          err instanceof AppError &&
          err.statusCode === 409 &&
          err.code === 'LISTA_ITEM_CONFLITO',
      );
    });

    it('aceita item com quantidade null na lista quando quantidadePedida é informada no pedido', async () => {
      const { tx, calls } = createMockTx({
        listaItems: [
          {
            id: 'lista-null-1',
            empresaId: 'emp-1',
            produtoId: 'prod-1',
            codigoLivre: null,
            marcaLivre: null,
            descricaoLivre: null,
            quantidade: null,
            status: StatusListaCompra.A_COMPRAR,
            produto: {
              id: 'prod-1',
              codigoErp: '5010',
              codigoFabricante: null,
              marca: 'BOSCH',
              descricao: 'Vela de Ignição',
            },
          },
        ],
      });

      const pedidoId = await executarGeracaoPedidoTx(tx, {
        empresaId: 'emp-1',
        fornecedorId: 'forn-1',
        criadoPorId: 'user-1',
        itensLista: [{ listaItemId: 'lista-null-1', quantidadePedida: 4 }],
        itensExtras: [],
      });

      assert.equal(pedidoId, 'pedido-1');
      assert.equal(calls.createdPedidoItems.length, 1);
      assert.equal(
        (calls.createdPedidoItems[0] as { quantidadePedida: number }).quantidadePedida,
        4,
      );
    });

    it('rejeita com 400 QUANTIDADE_INVALIDA quando item está sem quantidade e pedido não informa', async () => {
      const { tx } = createMockTx({
        listaItems: [
          {
            id: 'lista-null-2',
            empresaId: 'emp-1',
            produtoId: 'prod-1',
            codigoLivre: null,
            marcaLivre: null,
            descricaoLivre: null,
            quantidade: null,
            status: StatusListaCompra.A_COMPRAR,
            produto: {
              id: 'prod-1',
              codigoErp: '5010',
              codigoFabricante: null,
              marca: 'BOSCH',
              descricao: 'Vela de Ignição',
            },
          },
        ],
      });

      await assert.rejects(
        () =>
          executarGeracaoPedidoTx(tx, {
            empresaId: 'emp-1',
            fornecedorId: 'forn-1',
            criadoPorId: 'user-1',
            itensLista: [{ listaItemId: 'lista-null-2' }],
            itensExtras: [],
          }),
        (err: unknown) =>
          err instanceof AppError &&
          err.statusCode === 400 &&
          err.code === 'QUANTIDADE_INVALIDA',
      );
    });
  });

  describe('executarCancelamentoPedidoTx', () => {
    it('devolve itens para A_COMPRAR com pedidoItemId null quando devolverItensParaLista=true', async () => {
      const { tx, calls } = createMockTx({
        existingPedido: {
          id: 'pedido-1',
          status: StatusPedido.ABERTO,
          itens: [
            {
              id: 'pi-1',
              quantidadeRecebida: 0,
              listaCompraItens: [{ id: 'lista-1' }, { id: 'lista-2' }],
            },
          ],
        },
      });

      const result = await executarCancelamentoPedidoTx(tx, {
        pedidoId: 'pedido-1',
        empresaId: 'emp-1',
        devolverItensParaLista: true,
      });

      assert.deepEqual(result, { pedidoId: 'pedido-1', itensDevolvidos: 2 });
      assert.deepEqual(calls.pedidoStatusUpdates[0], { status: StatusPedido.CANCELADO });
      assert.deepEqual(calls.pedidoItemStatusUpdates[0], {
        status: StatusPedidoItem.CANCELADO,
      });
      assert.deepEqual(calls.listaUpdates[0], {
        where: { id: { in: ['lista-1', 'lista-2'] } },
        data: {
          status: StatusListaCompra.A_COMPRAR,
          pedidoItemId: null,
        },
      });
    });

    it('marca itens vinculados como CANCELADO quando devolverItensParaLista=false', async () => {
      const { tx, calls } = createMockTx({
        existingPedido: {
          id: 'pedido-1',
          status: StatusPedido.ABERTO,
          itens: [
            {
              id: 'pi-1',
              quantidadeRecebida: 0,
              listaCompraItens: [{ id: 'lista-1' }],
            },
          ],
        },
      });

      const result = await executarCancelamentoPedidoTx(tx, {
        pedidoId: 'pedido-1',
        devolverItensParaLista: false,
      });

      assert.deepEqual(result, { pedidoId: 'pedido-1', itensDevolvidos: 0 });
      assert.deepEqual(calls.listaUpdates[0], {
        where: { id: { in: ['lista-1'] } },
        data: {
          status: StatusListaCompra.CANCELADO,
        },
      });
    });
  });
});
