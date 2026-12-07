import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { parseErpTxtContent } from './importador-erp-txt.service';
import { MODELO_PRODUTOS_CSV, parseProdutosCsvContent } from './importador-produtos-csv';

describe('importador-produtos-csv', () => {
  it('faz parse do MODELO_PRODUTOS_CSV oficial normalizando SEM GTIN para null', () => {
    const result = parseProdutosCsvContent(MODELO_PRODUTOS_CSV);

    assert.equal(result.formatoDetectado, 'CSV');
    assert.equal(result.totalValidos, 2);
    assert.equal(result.ignorados, 0);

    assert.deepEqual(result.produtos[0], {
      codigoErp: '1001',
      codigoFabricante: 'FAB-001',
      ean: '7891234567890',
      marca: 'MARCA EXEMPLO',
      descricao: 'FILTRO DE OLEO MOTOR',
      aplicacao: 'LINHA LEVE 1.0 A 1.6',
      unidade: 'UN',
      estoqueErp: 12,
      estoqueMinimo: 3,
      precoVendaErp: 45.9,
      custoMedioErp: 24.5,
    });

    assert.deepEqual(result.produtos[1], {
      codigoErp: '1002',
      codigoFabricante: 'FAB-002',
      ean: null,
      marca: 'MARCA B',
      descricao: 'PASTILHA DE FREIO DIANTEIRA',
      aplicacao: 'SEDAN E HATCH 2018-2024',
      unidade: 'JG',
      estoqueErp: 5,
      estoqueMinimo: 2,
      precoVendaErp: 160,
      custoMedioErp: 95.4,
    });
  });

  it('aceita separador vírgula, UTF-8 com BOM, acentos no cabeçalho e alias codigo_barras', () => {
    const csv = [
      '\uFEFFCódigo ERP,Código Fabricante,Código Barras,Marca,Descrição,Aplicação,Unidade,Estoque ERP,Estoque Mínimo,Preço Venda ERP,Custo Médio ERP',
      '2001,FAB-2001,7890001112223,BOSCH,"VELA DE IGNIÇÃO, JOGO 4 UN",MOTOR 1.4 FLEX,jg,8.5,2,120.50,74.25',
      '2002,,SEM GTIN,,CABO DE VELAS,,,0,,65.00,38.00',
      ',FAB-SEM-ERP,,,ITEM SEM CODIGO ERP,,,,,,',
      '2001,FAB-2001,7890001112223,BOSCH,"VELA DE IGNIÇÃO ATUALIZADA",MOTOR 1.4 FLEX,JG,10,2,125.00,75.00',
    ].join('\r\n');

    const buffer = Buffer.from(csv, 'utf-8');
    const result = parseErpTxtContent(buffer, 'produtos.csv');

    assert.equal(result.formatoDetectado, 'CSV');
    assert.equal(result.totalValidos, 2);
    assert.equal(result.ignorados, 1);

    assert.deepEqual(result.produtos[0], {
      codigoErp: '2001',
      codigoFabricante: 'FAB-2001',
      ean: '7890001112223',
      marca: 'BOSCH',
      descricao: 'VELA DE IGNIÇÃO ATUALIZADA',
      aplicacao: 'MOTOR 1.4 FLEX',
      unidade: 'JG',
      estoqueErp: 10,
      estoqueMinimo: 2,
      precoVendaErp: 125,
      custoMedioErp: 75,
    });

    assert.deepEqual(result.produtos[1], {
      codigoErp: '2002',
      codigoFabricante: null,
      ean: null,
      marca: null,
      descricao: 'CABO DE VELAS',
      aplicacao: null,
      unidade: null,
      estoqueErp: 0,
      estoqueMinimo: null,
      precoVendaErp: 65,
      custoMedioErp: 38,
    });
  });

  it('detecta CSV automaticamente mesmo sem extensão .csv e decodifica Windows-1252', () => {
    const csv = [
      'codigo_erp;descricao;marca;estoque_erp;preco_venda_erp',
      '3001;FILTRO DIREÇÃO HIDRÁULICA;TECFIL;3,000;59,90',
    ].join('\r\n');

    const buffer = Buffer.from(csv, 'latin1');
    const result = parseErpTxtContent(buffer);

    assert.equal(result.formatoDetectado, 'CSV');
    assert.equal(result.totalValidos, 1);
    assert.equal(result.produtos[0].descricao, 'FILTRO DIREÇÃO HIDRÁULICA');
    assert.equal(result.produtos[0].unidade, null);
    assert.equal(result.produtos[0].estoqueErp, 3);
    assert.equal(result.produtos[0].precoVendaErp, 59.9);
  });

  it('rejeita CSV sem colunas obrigatórias codigo_erp e descricao', () => {
    const csv = ['marca;unidade;estoque_erp', 'MANN;UN;10'].join('\n');

    assert.throws(
      () => parseProdutosCsvContent(csv),
      (err: unknown) =>
        err instanceof Error && err.message.includes('codigo_erp') && err.message.includes('descricao'),
    );
  });
});
