import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { Prisma, StatusPedido, StatusPedidoItem } from '@prisma/client';
import {
  buildDashboardResponse,
  serializeDashboardListaItem,
  serializeDashboardPedido,
} from './dashboard.service';

describe('dashboard.service', () => {
  describe('serializeDashboardListaItem', () => {
    it('prioriza dados do produto vinculado e converte Decimal e data ISO', () => {
      const createdAt = new Date('2026-12-01T14:30:00.000Z');
      const dto = serializeDashboardListaItem({
        id: 'item-1',
        codigoLivre: 'LIVRE-1',
        marcaLivre: 'MARCA-L',
        descricaoLivre: 'Descrição livre',
        quantidade: new Prisma.Decimal('4.5000'),
        urgente: true,
        observacao: '  Cliente aguardando no balcão  ',
        createdAt,
        criadoPor: { nome: 'Carlos Balcão' },
        produto: {
          codigoErp: null,
          codigoFabricante: 'FAB-990',
          marca: 'BOSCH',
          descricao: 'Filtro de Óleo Blindado',
          unidade: 'PC',
        },
      });

      assert.deepEqual(dto, {
        id: 'item-1',
        descricao: 'Filtro de Óleo Blindado',
        codigo: 'FAB-990',
        marca: 'BOSCH',
        quantidade: 4.5,
        unidade: 'PC',
        urgente: true,
        observacao: 'Cliente aguardando no balcão',
        criadoPorNome: 'Carlos Balcão',
        createdAt: '2026-12-01T14:30:00.000Z',
      });
    });

    it('aceita item avulso sem quantidade e aplica fallbacks padrão', () => {
      const createdAt = new Date('2026-12-02T09:15:00.000Z');
      const avulso = serializeDashboardListaItem({
        id: 'item-2',
        codigoLivre: '  AV-123 ',
        marcaLivre: null,
        descricaoLivre: '   ',
        quantidade: null,
        urgente: false,
        observacao: '   ',
        createdAt,
        criadoPor: { nome: 'Ana Compras' },
        produto: null,
      });

      assert.deepEqual(avulso, {
        id: 'item-2',
        descricao: 'AV-123',
        codigo: 'AV-123',
        marca: null,
        quantidade: null,
        unidade: 'UN',
        urgente: false,
        observacao: null,
        criadoPorNome: 'Ana Compras',
        createdAt: '2026-12-02T09:15:00.000Z',
      });

      const semDados = serializeDashboardListaItem({
        id: 'item-3',
        codigoLivre: null,
        marcaLivre: null,
        descricaoLivre: null,
        quantidade: null,
        urgente: false,
        observacao: null,
        createdAt,
        criadoPor: { nome: 'Ana Compras' },
        produto: null,
      });

      assert.equal(semDados.descricao, 'Item avulso');
      assert.equal(semDados.codigo, null);
    });
  });

  describe('serializeDashboardPedido', () => {
    it('calcula resumo de pedido PARCIAL com nomeFantasia e valorTotalEstimado', () => {
      const createdAt = new Date('2026-12-03T10:00:00.000Z');
      const dto = serializeDashboardPedido({
        id: 'ped-1',
        numero: 42,
        status: StatusPedido.PARCIAL,
        createdAt,
        fornecedor: {
          nomeFantasia: 'Distribuidora Central',
          razaoSocial: 'Distribuidora Central Peças Ltda',
        },
        itens: [
          {
            quantidadePedida: new Prisma.Decimal('4'),
            quantidadeRecebida: new Prisma.Decimal('4'),
            valorUnitario: new Prisma.Decimal('25.50'),
            status: StatusPedidoItem.RECEBIDO,
          },
          {
            quantidadePedida: new Prisma.Decimal('6'),
            quantidadeRecebida: new Prisma.Decimal('2'),
            valorUnitario: new Prisma.Decimal('10.00'),
            status: StatusPedidoItem.PARCIAL,
          },
        ],
      });

      assert.deepEqual(dto, {
        id: 'ped-1',
        numero: 42,
        fornecedorNome: 'Distribuidora Central',
        status: 'PARCIAL',
        totalItens: 2,
        itensRecebidos: 1,
        percentualRecebido: 60,
        valorTotalEstimado: 162,
        createdAt: '2026-12-03T10:00:00.000Z',
      });
    });

    it('usa razaoSocial e valorTotalEstimado null para pedido ABERTO sem valores', () => {
      const createdAt = new Date('2026-12-03T11:00:00.000Z');
      const dto = serializeDashboardPedido({
        id: 'ped-2',
        numero: 43,
        status: StatusPedido.ABERTO,
        createdAt,
        fornecedor: {
          nomeFantasia: null,
          razaoSocial: 'Auto Peças Nacional S/A',
        },
        itens: [
          {
            quantidadePedida: new Prisma.Decimal('5'),
            quantidadeRecebida: new Prisma.Decimal('0'),
            valorUnitario: null,
            status: StatusPedidoItem.PENDENTE,
          },
        ],
      });

      assert.deepEqual(dto, {
        id: 'ped-2',
        numero: 43,
        fornecedorNome: 'Auto Peças Nacional S/A',
        status: 'ABERTO',
        totalItens: 1,
        itensRecebidos: 0,
        percentualRecebido: 0,
        valorTotalEstimado: null,
        createdAt: '2026-12-03T11:00:00.000Z',
      });
    });
  });

  describe('buildDashboardResponse', () => {
    it('consolida KPIs e preserva ordenação das listas do dashboard', () => {
      const d1 = new Date('2026-12-04T08:00:00.000Z');
      const result = buildDashboardResponse({
        itensAComprar: 12,
        itensUrgentes: 3,
        pedidosAbertos: 4,
        pedidosParciais: 2,
        produtosAbaixoMinimoRows: [{ total: 7 }],
        produtosSemCodigoErp: 5,
        xmlsPendentes: 1,
        listaRows: [
          {
            id: 'i-urg',
            codigoLivre: null,
            marcaLivre: null,
            descricaoLivre: null,
            quantidade: new Prisma.Decimal('2'),
            urgente: true,
            observacao: null,
            createdAt: d1,
            criadoPor: { nome: 'Balcão' },
            produto: {
              codigoErp: 'ERP-01',
              codigoFabricante: null,
              marca: 'NAKATA',
              descricao: 'Amortecedor Dianteiro',
              unidade: 'UN',
            },
          },
        ],
        pedidoRows: [
          {
            id: 'p-1',
            numero: 100,
            status: StatusPedido.ABERTO,
            createdAt: d1,
            fornecedor: { nomeFantasia: 'Fornecedor Alpha', razaoSocial: 'Alpha Ltda' },
            itens: [],
          },
        ],
      });

      assert.deepEqual(result.kpis, {
        itensAComprar: 12,
        itensUrgentes: 3,
        pedidosAbertos: 4,
        pedidosParciais: 2,
        produtosAbaixoMinimo: 7,
        produtosSemCodigoErp: 5,
        xmlsPendentes: 1,
      });
      assert.equal(result.itensRecentesLista.length, 1);
      assert.equal(result.itensRecentesLista[0]?.codigo, 'ERP-01');
      assert.equal(result.pedidosEmAndamento.length, 1);
      assert.equal(result.pedidosEmAndamento[0]?.numero, 100);

      const emptyMin = buildDashboardResponse({
        itensAComprar: 0,
        itensUrgentes: 0,
        pedidosAbertos: 0,
        pedidosParciais: 0,
        produtosAbaixoMinimoRows: [],
        produtosSemCodigoErp: 0,
        xmlsPendentes: 0,
        listaRows: [],
        pedidoRows: [],
      });
      assert.equal(emptyMin.kpis.produtosAbaixoMinimo, 0);
    });
  });
});
