import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { decodeWindows1252, parseDecimalBr, parseErpTxtContent } from './importador-erp-txt.service';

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
    assert.equal(parseDecimalBr('  -2,000 '), -2);
    assert.equal(parseDecimalBr('  2,500- '), -2.5);
    assert.equal(parseDecimalBr('   '), null);
  });

  it('faz o parse do relatório TXT do ERP ignorando cabeçalhos, linhas em branco e Total Geral', () => {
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
      // Linha com codigoErp vazio deve ir para ignorados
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
      // Linha duplicada do mesmo codigoErp deve manter o último registro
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

    assert.equal(result.totalLinhasLidas, 11);
    assert.equal(result.ignorados, 1);
    assert.equal(result.totalValidos, 2);
    assert.equal(result.produtos.length, 2);

    assert.deepEqual(result.produtos[0], {
      emp: '0001',
      codigoErp: '0001-FILTRO-001',
      marca: 'MANN',
      descricao: 'FILTRO ÓLEO DIREÇÃO ATUAL',
      unidade: 'UN',
      estoqueErp: 15,
      precoVendaErp: 950,
      custoMedioErp: 480,
    });

    assert.deepEqual(result.produtos[1], {
      emp: '0001',
      codigoErp: '0002-PISTAO',
      marca: null,
      descricao: 'PISTÃO CÂMBIO AUTOMÁTICO',
      unidade: 'UN',
      estoqueErp: 1050.5,
      precoVendaErp: 1420,
      custoMedioErp: 890.15,
    });
  });
});
