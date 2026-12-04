import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  StatusListaCompra,
  StatusPedido,
  StatusPedidoItem,
} from '@prisma/client';
import { AppError } from '../lib/errors';
import {
  assertPedidoPodeSerCancelado,
  buildDescricaoSnapshot,
  calcularResumoPedido,
  executarCancelamentoPedidoTx,
  executarGeracaoPedidoTx,
  validateListaItensParaPedido,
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

describe('pedidos.service', () => {
  describe('buildDescricaoSnapshot', () => {
    it('formata produto do catálogo com marca, descrição e código ERP', () => {
      const snapshot = buildDescricaoSnapshot({
        produto: {
          marca: 'COFAP',
          descricao: 'Amortecedor Dianteiro',
          codigoErp: '10025',
          codigoFabricante: 'GP32998',
        },
      });
      assert.equal(snapshot, '[COFAP] Amortecedor Dianteiro (10025)');
    });

    it('usa código do fabricante quando não há código ERP', () => {
      const snapshot = buildDescricaoSnapshot({
        produto: {
          marca: 'NAKATA',
          descricao: 'Pivô Suspensão',
          codigoErp: null,
          codigoFabricante: 'N3010',
        },
      });
      assert.equal(snapshot, '[NAKATA] Pivô Suspensão (N3010)');
    });

    it('formata item avulso sem marca e evita duplicar quando só há código livre', () => {
      assert.equal(
        buildDescricaoSnapshot({
          marcaLivre: 'SKF',
          descricaoLivre: 'Rolamento Roda Traseira',
          codigoLivre: 'VKBC20015',
        }),
        '[SKF] Rolamento Roda Traseira (VKBC20015)',
      );

      assert.equal(
        buildDescricaoSnapshot({
          marcaLivre: null,
          descricaoLivre: null,
          codigoLivre: 'REF-9988',
        }),
        'REF-9988',
      );
    });
  });

  describe('validateListaItensParaPedido', () => {
    it('aceita todos os itens quando pertencem à empresa e estão A_COMPRAR', () => {
      assert.doesNotThrow(() =>
        validateListaItensParaPedido({
          requestedIds: ['id-1', 'id-2'],
          empresaId: 'emp-1',
          foundItems: [
            { id: 'id-1', empresaId: 'emp-1', status: StatusListaCompra.A_COMPRAR },
            { id: 'id-2', empresaId: 'emp-1', status: StatusListaCompra.A_COMPRAR },
          ],
        }),
      );
    });

    it('lança HTTP 409 quando algum item já está EM_PEDIDO ou CANCELADO', () => {
      assert.throws(
        () =>
          validateListaItensParaPedido({
            requestedIds: ['id-1', 'id-2'],
            empresaId: 'emp-1',
            foundItems: [
              { id: 'id-1', empresaId: 'emp-1', status: StatusListaCompra.A_COMPRAR },
              { id: 'id-2', empresaId: 'emp-1', status: StatusListaCompra.EM_PEDIDO },
            ],
          }),
        (err: unknown) =>
          err instanceof AppError &&
          err.statusCode === 409 &&
          err.code === 'LISTA_ITEM_CONFLITO',
      );

      assert.throws(
        () =>
          validateListaItensParaPedido({
            requestedIds: ['id-1'],
            empresaId: 'emp-1',
            foundItems: [
              { id: 'id-1', empresaId: 'emp-1', status: StatusListaCompra.CANCELADO },
            ],
          }),
        (err: unknown) => err instanceof AppError && err.statusCode === 409,
      );
    });

    it('lança HTTP 409 quando item pertence a outra empresa ou não existe', () => {
      assert.throws(
        () =>
          validateListaItensParaPedido({
            requestedIds: ['id-1'],
            empresaId: 'emp-1',
            foundItems: [
              { id: 'id-1', empresaId: 'emp-2', status: StatusListaCompra.A_COMPRAR },
            ],
          }),
        (err: unknown) =>
          err instanceof AppError &&
          err.statusCode === 409 &&
          err.code === 'LISTA_ITEM_EMPRESA_INVALIDA',
      );

      assert.throws(
        () =>
          validateListaItensParaPedido({
            requestedIds: ['id-inexistente'],
            empresaId: 'emp-1',
            foundItems: [],
          }),
        (err: unknown) =>
          err instanceof AppError &&
          err.statusCode === 409 &&
          err.code === 'LISTA_ITEM_NAO_ENCONTRADO',
      );
    });
  });

  describe('assertPedidoPodeSerCancelado', () => {
    it('permite cancelar pedido ABERTO sem recebimentos', () => {
      assert.doesNotThrow(() =>
        assertPedidoPodeSerCancelado({
          status: StatusPedido.ABERTO,
          itens: [{ quantidadeRecebida: 0 }, { quantidadeRecebida: 0 }],
        }),
      );
    });

    it('bloqueia cancelamento se status não for ABERTO ou se houver recebimento', () => {
      assert.throws(
        () =>
          assertPedidoPodeSerCancelado({
            status: StatusPedido.PARCIAL,
            itens: [{ quantidadeRecebida: 0 }],
          }),
        (err: unknown) =>
          err instanceof AppError &&
          err.statusCode === 409 &&
          err.code === 'PEDIDO_NAO_CANCELAVEL',
      );

      assert.throws(
        () =>
          assertPedidoPodeSerCancelado({
            status: StatusPedido.ABERTO,
            itens: [{ quantidadeRecebida: 2 }],
          }),
        (err: unknown) =>
          err instanceof AppError &&
          err.statusCode === 409 &&
          err.code === 'PEDIDO_COM_RECEBIMENTO',
      );
    });
  });

  describe('calcularResumoPedido', () => {
    it('calcula percentuais, contagens e valor total estimado', () => {
      const resumo = calcularResumoPedido([
        {
          quantidadePedida: 4,
          quantidadeRecebida: 4,
          valorUnitario: 50,
          status: StatusPedidoItem.RECEBIDO,
        },
        {
          quantidadePedida: 6,
          quantidadeRecebida: 2,
          valorUnitario: 25.5,
          status: StatusPedidoItem.PARCIAL,
        },
      ]);

      assert.equal(resumo.totalItens, 2);
      assert.equal(resumo.itensRecebidosCompletos, 1);
      assert.equal(resumo.totalQuantidadePedida, 10);
      assert.equal(resumo.totalQuantidadeRecebida, 6);
      assert.equal(resumo.percentualRecebido, 60);
      assert.equal(resumo.valorTotalEstimado, 353);
    });

    it('retorna valorTotalEstimado null quando nenhum item tem valor unitário', () => {
      const resumo = calcularResumoPedido([
        {
          quantidadePedida: 2,
          quantidadeRecebida: 0,
          valorUnitario: null,
        },
      ]);
      assert.equal(resumo.valorTotalEstimado, null);
      assert.equal(resumo.percentualRecebido, 0);
    });
  });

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
