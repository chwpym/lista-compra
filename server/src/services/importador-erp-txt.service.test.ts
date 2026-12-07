import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  decodeWindows1252,
  parseDecimalBr,
  parseErpTxtContent,
} from './importador-erp-txt.service';

interface FixedLineInput {
  emp?: string;
  codigoErp?: string;
  marca?: string;
  descricao?: string;
  unidade?: string;
  estoqueErp?: string;
  middlePadding?: string;
  precoVendaErp?: string;
  custoMedioErp?: string;
}

function padRight(value: string, length: number): string {
  return value.slice(0, length).padEnd(length, ' ');
}

function padLeft(value: string, length: number): string {
  return value.slice(0, length).padStart(length, ' ');
}

function buildErpLine(input: FixedLineInput): string {
  const emp = padRight(input.emp ?? '0001', 4);
  const sep = ' ';
  const codigoErp = padRight(input.codigoErp ?? '', 31); // 5..36
  const marca = padRight(input.marca ?? '', 6); // 36..42
  const descricao = padRight(input.descricao ?? '', 26); // 42..68
  const unidade = padRight(input.unidade ?? '', 3); // 68..71
  const estoqueErp = padLeft(input.estoqueErp ?? '', 12); // 71..83
  const middle = padRight(input.middlePadding ?? '', 24); // 83..107
  const precoVendaErp = padLeft(input.precoVendaErp ?? '', 13); // 107..120
  const custoMedioErp = padLeft(input.custoMedioErp ?? '', 13); // 120..133

  return `${emp}${sep}${codigoErp}${marca}${descricao}${unidade}${estoqueErp}${middle}${precoVendaErp}${custoMedioErp}`;
}

interface DynamicRowSpec {
  codigo: string;
  codigoFabricante: string;
  ean: string;
  marca: string;
  descricao: string;
  aplicacao: string;
  estoque: string;
  preco: string;
  custo: string;
  dataUltima: string;
}

function buildDynamicReportRow(spec: DynamicRowSpec): string {
  return [
    padRight(spec.codigo, 12),
    padRight(spec.codigoFabricante, 20),
    padRight(spec.ean, 18),
    padRight(spec.marca, 12),
    padRight(spec.descricao, 34),
    padRight(spec.aplicacao, 24),
    padLeft(spec.estoque, 14),
    padLeft(spec.preco, 12),
    padLeft(spec.custo, 14),
    padRight(spec.dataUltima, 12),
  ].join('');
}

describe('importador-erp-txt.service', () => {
  it('decodifica acentuação Windows-1252 / Latin-1 corretamente', () => {
    const latin1Buffer = Buffer.from(
      'Posição de Estoque Simplificado - Disponível / Custo Médio - DIREÇÃO',
      'latin1',
    );
    const decoded = decodeWindows1252(latin1Buffer);
    assert.equal(
      decoded,
      'Posição de Estoque Simplificado - Disponível / Custo Médio - DIREÇÃO',
    );
  });

  it('converte números decimais brasileiros corretamente', () => {
    assert.equal(parseDecimalBr('   1,000 '), 1);
    assert.equal(parseDecimalBr(' 1.250,500 '), 1250.5);
    assert.equal(parseDecimalBr('   920,00 '), 920);
    assert.equal(parseDecimalBr('   463,40 '), 463.4);
    assert.equal(parseDecimalBr('   0,000 '), 0);
    assert.equal(parseDecimalBr('  -2,000 '), -2);
    assert.equal(parseDecimalBr('  2,500- '), -2.5);
    assert.equal(parseDecimalBr('   '), null);
  });

  it('mantém compatibilidade total com o TXT Simplificado (Emp. Codigo...)', () => {
    const lines = [
      'EMPRESA MATRIZ LTDA                                  Pag.: 0001',
      'Posição de Estoque Simplificado - Disponível / Custo Médio',
      '-------------------------------------------------------------------------------------------------------------------------------------',
      'Emp. Codigo                          Marca Descricao                  UN   Estoque                         Preco Venda    Custo Medio',
      '',
      buildErpLine({
        emp: '0001',
        codigoErp: '0001-FILTRO-001',
        marca: 'MANN',
        descricao: 'FILTRO ÓLEO DIREÇÃO',
        unidade: 'PC',
        estoqueErp: '12,000',
        precoVendaErp: '920,00',
        custoMedioErp: '463,40',
      }),
      buildErpLine({
        emp: '0001',
        codigoErp: '0002-PISTAO',
        marca: '',
        descricao: 'PISTÃO CÂMBIO AUTOMÁTICO',
        unidade: '',
        estoqueErp: '1.050,500',
        precoVendaErp: '1.420,00',
        custoMedioErp: '890,15',
      }),
      buildErpLine({
        emp: '0001',
        codigoErp: '',
        marca: 'BOSCH',
        descricao: 'ITEM SEM CODIGO',
        unidade: 'UN',
        estoqueErp: '1,000',
        precoVendaErp: '10,00',
        custoMedioErp: '5,00',
      }),
      buildErpLine({
        emp: '0001',
        codigoErp: '0001-FILTRO-001',
        marca: 'MANN',
        descricao: 'FILTRO ÓLEO DIREÇÃO ATUAL',
        unidade: 'UN',
        estoqueErp: '15,000',
        precoVendaErp: '950,00',
        custoMedioErp: '480,00',
      }),
      '-------------------------------------------------------------------------------------------------------------------------------------',
      'Total Geral                                                                1.065,500                       2.370,00        1.370,15',
      '',
    ];

    const buffer = Buffer.from(lines.join('\r\n'), 'latin1');
    const result = parseErpTxtContent(buffer);

    assert.equal(result.formatoDetectado, 'TXT_SIMPLIFICADO');
    assert.equal(result.totalLinhasLidas, 11);
    assert.equal(result.ignorados, 1);
    assert.equal(result.totalValidos, 2);
    assert.equal(result.produtos.length, 2);

    assert.deepEqual(result.produtos[0], {
      codigoErp: '0001-FILTRO-001',
      codigoFabricante: null,
      ean: null,
      marca: 'MANN',
      descricao: 'FILTRO ÓLEO DIREÇÃO ATUAL',
      aplicacao: null,
      unidade: 'UN',
      estoqueErp: 15,
      estoqueMinimo: null,
      precoVendaErp: 950,
      custoMedioErp: 480,
    });

    assert.deepEqual(result.produtos[1], {
      codigoErp: '0002-PISTAO',
      codigoFabricante: null,
      ean: null,
      marca: null,
      descricao: 'PISTÃO CÂMBIO AUTOMÁTICO',
      aplicacao: null,
      unidade: null,
      estoqueErp: 1050.5,
      estoqueMinimo: null,
      precoVendaErp: 1420,
      custoMedioErp: 890.15,
    });
  });

  it('detecta e faz parse do TXT Dinâmico por Cabeçalho com acentos Windows-1252 e colunas numéricas à direita', () => {
    const header = [
      padRight('Código', 12),
      padRight('Código Fabricante', 20),
      padRight('Código De Barra', 18),
      padRight('Marca', 12),
      padRight('Descrição Do Produto', 34),
      padRight('Aplicação', 24),
      padRight('Estoque Disp', 14),
      padRight('Preço', 12),
      padRight('Custo Última', 14),
      padRight('Data Última', 12),
    ].join('');

    const lines = [
      'Arquivo: relatorio_produtos.txt',
      'Cadastro Geral de Produtos                                             Pag.: 0001',
      '07/12/2026 14:30',
      '----------------------------------------------------------------------------------------------------------------------------------------------------------------------------',
      header,
      '----------------------------------------------------------------------------------------------------------------------------------------------------------------------------',
      buildDynamicReportRow({
        codigo: '001045',
        codigoFabricante: 'FAB-9981',
        ean: '7891234567890',
        marca: 'COFAP',
        descricao: 'AMORTECEDOR SUSPENSÃO DIANTEIRA',
        aplicacao: 'SEDAN 1.6 2015-2022',
        estoque: '0,000',
        preco: '160,00',
        custo: '263,76',
        dataUltima: '  /  /  ',
      }),
      buildDynamicReportRow({
        codigo: '001046',
        codigoFabricante: 'FAB-7720',
        ean: 'SEM GTIN',
        marca: '',
        descricao: 'BUCHA BANDEJA DIREÇÃO HIDRÁULICA',
        aplicacao: '',
        estoque: '14,500',
        preco: '48,90',
        custo: '22,10',
        dataUltima: '01/11/2026',
      }),
      // Cabeçalho repetido de página seguinte deve ser ignorado
      'Cadastro Geral de Produtos                                             Pag.: 0002',
      header,
      // Linha sem código deve ser ignorada
      buildDynamicReportRow({
        codigo: '',
        codigoFabricante: '',
        ean: '',
        marca: 'BOSCH',
        descricao: 'ITEM SEM CODIGO',
        aplicacao: '',
        estoque: '1,000',
        preco: '10,00',
        custo: '5,00',
        dataUltima: '  /  /  ',
      }),
      'Total Geral: 2 itens',
    ];

    const buffer = Buffer.from(lines.join('\r\n'), 'latin1');
    const result = parseErpTxtContent(buffer, 'catalogo.txt');

    assert.equal(result.formatoDetectado, 'TXT_DINAMICO');
    assert.equal(result.totalValidos, 2);
    assert.equal(result.ignorados, 1);

    assert.deepEqual(result.produtos[0], {
      codigoErp: '001045',
      codigoFabricante: 'FAB-9981',
      ean: '7891234567890',
      marca: 'COFAP',
      descricao: 'AMORTECEDOR SUSPENSÃO DIANTEIRA',
      aplicacao: 'SEDAN 1.6 2015-2022',
      unidade: null,
      estoqueErp: 0,
      estoqueMinimo: null,
      precoVendaErp: 160,
      custoMedioErp: 263.76,
    });

    assert.deepEqual(result.produtos[1], {
      codigoErp: '001046',
      codigoFabricante: 'FAB-7720',
      ean: null,
      marca: null,
      descricao: 'BUCHA BANDEJA DIREÇÃO HIDRÁULICA',
      aplicacao: null,
      unidade: null,
      estoqueErp: 14.5,
      estoqueMinimo: null,
      precoVendaErp: 48.9,
      custoMedioErp: 22.1,
    });
  });

  it('suporta TXT Dinâmico com colunas em ordem alternativa, unidade e estoque mínimo', () => {
    const header = [
      padRight('Descrição', 30),
      padRight('Código Fabricante', 20),
      padRight('Unidade', 10),
      padRight('Estoque Mínimo', 16),
      padRight('Estoque', 12),
      padRight('Preço', 12),
    ].join('');

    const row = [
      padRight('CORREIA DENTADA MOTOR', 30),
      padRight('CT-402', 20),
      padRight('pc', 10),
      padLeft('4,000', 16),
      padLeft('10,000', 12),
      padLeft('85,50', 12),
    ].join('');

    const result = parseErpTxtContent([header, row].join('\n'));

    assert.equal(result.formatoDetectado, 'TXT_DINAMICO');
    assert.equal(result.totalValidos, 1);
    assert.deepEqual(result.produtos[0], {
      codigoErp: 'CT-402',
      codigoFabricante: 'CT-402',
      ean: null,
      marca: null,
      descricao: 'CORREIA DENTADA MOTOR',
      aplicacao: null,
      unidade: 'PC',
      estoqueErp: 10,
      estoqueMinimo: 4,
      precoVendaErp: 85.5,
      custoMedioErp: null,
    });
  });
});
