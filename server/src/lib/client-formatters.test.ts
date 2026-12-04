import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { formatRelativeDateBr } from '../../../client/src/lib/formatters';
import { buildPedidoWhatsappText } from '../../../client/src/lib/pedido-whatsapp';
import type { PedidoDetalhe } from '../../../client/src/types/pedidos';

function makePedidoFixture(overrides?: Partial<PedidoDetalhe>): PedidoDetalhe {
  return {
    id: 'ped-1',
    numero: 42,
    empresaId: 'emp-1',
    fornecedorId: 'forn-1',
    status: 'ABERTO',
    observacao: null,
    criadoPorId: 'user-1',
    createdAt: '2026-12-04T15:00:00.000Z',
    updatedAt: '2026-12-04T15:00:00.000Z',
    empresa: {
      id: 'emp-1',
      codigoErp: '0001',
      razaoSocial: 'Matriz Auto Peças',
      cnpj: '11222333000181',
    },
    fornecedor: {
      id: 'forn-1',
      tipo: 'PJ',
      documento: '11222333000181',
      razaoSocial: 'Distribuidora Exemplo LTDA',
      nomeFantasia: 'Exemplo Peças',
      telefone: '11999990000',
      email: null,
    },
    criadoPor: { id: 'user-1', nome: 'Operador' },
    itens: [
      {
        id: 'pi-1',
        pedidoId: 'ped-1',
        produtoId: 'prod-1',
        descricaoSnapshot: 'Vela de Ignição',
        quantidadePedida: 4,
        quantidadeRecebida: 0,
        saldoFaltante: 4,
        valorUnitario: null,
        status: 'PENDENTE',
        createdAt: '2026-12-04T15:00:00.000Z',
        updatedAt: '2026-12-04T15:00:00.000Z',
        produto: {
          id: 'prod-1',
          codigoErp: '100',
          codigoFabricante: null,
          ean: null,
          marca: 'NGK',
          descricao: 'Vela de Ignição',
          unidade: 'UN',
          estoqueErp: 2,
          custoMedioErp: null,
        },
        vinculoFornecedor: null,
        listaCompraOrigem: [],
      },
    ],
    xmlImportacoes: [],
    resumo: {
      totalItens: 1,
      itensPendentes: 1,
      itensParciais: 0,
      itensRecebidos: 0,
      itensDevolvidos: 0,
      itensCancelados: 0,
      somaQtdPedida: 4,
      somaQtdRecebida: 0,
      percentualRecebido: 0,
      valorTotalEstimado: null,
    },
    podeCancelar: true,
    ...overrides,
  };
}

describe('client formatters & pedido-whatsapp', () => {
  it('formatRelativeDateBr retorna "agora" para timestamps no presente ou ligeiramente no futuro', () => {
    const nowMs = new Date('2026-12-04T15:00:00.000Z').getTime();
    assert.equal(formatRelativeDateBr('2026-12-04T15:03:00.000Z', nowMs), 'agora');
    assert.equal(formatRelativeDateBr('2026-12-04T15:00:00.000Z', nowMs), 'agora');

    const past = formatRelativeDateBr('2026-12-04T14:55:00.000Z', nowMs);
    assert.match(past, /há 5 minutos/i);
  });

  it('buildPedidoWhatsappText omite valor unitário e total estimado quando nulos ou zero', () => {
    const semValor = buildPedidoWhatsappText(makePedidoFixture());
    assert.ok(!semValor.includes('R$'));
    assert.ok(!semValor.includes('Total estimado'));

    const comZero = buildPedidoWhatsappText(
      makePedidoFixture({
        itens: [
          {
            ...makePedidoFixture().itens[0],
            valorUnitario: 0,
          },
        ],
        resumo: {
          ...makePedidoFixture().resumo,
          valorTotalEstimado: 0,
        },
      }),
    );
    assert.ok(!comZero.includes('R$'));
    assert.ok(!comZero.includes('Total estimado'));
  });

  it('buildPedidoWhatsappText inclui valor unitário e total estimado quando maiores que zero', () => {
    const comValor = buildPedidoWhatsappText(
      makePedidoFixture({
        itens: [
          {
            ...makePedidoFixture().itens[0],
            valorUnitario: 25.5,
          },
        ],
        resumo: {
          ...makePedidoFixture().resumo,
          valorTotalEstimado: 102,
        },
      }),
    );
    assert.ok(comValor.includes('R$\u00a025,50') || comValor.includes('R$ 25,50'));
    assert.ok(comValor.includes('*Total estimado:*'));
  });
});
