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
  validateListaItensParaPedido,
} from './pedidos-regras';

describe('pedidos-regras', () => {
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
});
