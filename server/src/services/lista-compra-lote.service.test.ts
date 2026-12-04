import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { Prisma, StatusListaCompra } from '@prisma/client';
import { AppError } from '../lib/errors';
import {
  executarCriarItensListaLoteTx,
  type ListaCompraLoteTxClient,
} from './lista-compra-lote.service';

function createMockLoteTx(existingProdutoIds: string[]) {
  const createdPayloads: Array<{
    empresaId: string;
    produtoId: string;
    quantidade: number | null;
    urgente: boolean;
    observacao: string | null;
    status: StatusListaCompra;
    criadoPorId: string;
  }> = [];

  let seq = 0;

  const tx: ListaCompraLoteTxClient = {
    produto: {
      async findMany() {
        return existingProdutoIds.map((id) => ({ id }));
      },
    },
    listaCompraItem: {
      async create(args) {
        seq += 1;
        createdPayloads.push(args.data);
        return {
          id: `lista-item-${seq}`,
          empresaId: args.data.empresaId,
          produtoId: args.data.produtoId,
          codigoLivre: null,
          marcaLivre: null,
          descricaoLivre: null,
          aplicacaoLivre: null,
          quantidade:
            args.data.quantidade !== null ? new Prisma.Decimal(args.data.quantidade) : null,
          urgente: args.data.urgente,
          observacao: args.data.observacao,
          status: args.data.status,
          criadoPorId: args.data.criadoPorId,
          pedidoItemId: null,
          origemPedidoItemId: null,
          createdAt: new Date('2026-12-04T12:00:00Z'),
          updatedAt: new Date('2026-12-04T12:00:00Z'),
          criadoPor: { id: args.data.criadoPorId, nome: 'Comprador' },
          produto: {
            id: args.data.produtoId,
            codigoErp: `ERP-${seq}`,
            codigoFabricante: null,
            ean: null,
            marca: 'BOSCH',
            descricao: `Peça ${seq}`,
            aplicacao: null,
            unidade: 'UN',
            estoqueErp: null,
            estoqueMinimo: null,
            precoVendaErp: null,
            custoMedioErp: null,
            ativo: true,
            createdAt: new Date('2026-12-04T12:00:00Z'),
            updatedAt: new Date('2026-12-04T12:00:00Z'),
            _count: { fornecedores: 0 },
          },
          pedidoItem: null,
          origemPedidoItem: null,
        };
      },
    },
  };

  return { tx, createdPayloads };
}

describe('lista-compra-lote.service', () => {
  it('inclui itens em lote permitindo quantidade null (A definir) e quantidade > 0', async () => {
    const { tx, createdPayloads } = createMockLoteTx(['prod-1', 'prod-2']);

    const result = await executarCriarItensListaLoteTx(tx, {
      empresaId: 'emp-1',
      userId: 'user-1',
      itens: [
        { produtoId: 'prod-1', quantidade: null, urgente: false, observacao: null },
        { produtoId: 'prod-2', quantidade: 4.5, urgente: true, observacao: 'Cliente aguardando' },
      ],
    });

    assert.equal(result.totalAdicionados, 2);
    assert.equal(createdPayloads.length, 2);
    assert.equal(result.items[0].quantidade, null);
    assert.equal(result.items[1].quantidade, 4.5);
    assert.equal(result.items[1].urgente, true);
    assert.equal(result.items[1].observacao, 'Cliente aguardando');
  });

  it('lança 404 PRODUTO_NOT_FOUND quando algum produto não existe', async () => {
    const { tx } = createMockLoteTx(['prod-1']);

    await assert.rejects(
      () =>
        executarCriarItensListaLoteTx(tx, {
          empresaId: 'emp-1',
          userId: 'user-1',
          itens: [
            { produtoId: 'prod-1', quantidade: 1, urgente: false },
            { produtoId: 'prod-inexistente', quantidade: null, urgente: false },
          ],
        }),
      (err: unknown) =>
        err instanceof AppError && err.statusCode === 404 && err.code === 'PRODUTO_NOT_FOUND',
    );
  });
});
