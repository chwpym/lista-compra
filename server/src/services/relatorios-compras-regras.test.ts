import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  buildHistoricoPrecosProduto,
  buildRelatorioCompras,
  calcularValorUnitarioConvertido,
  gerarCsvRelatorioCompras,
  type EntradaHistoricoPrecoInput,
  type NotaRelatorioInput,
} from './relatorios-compras-regras';

describe('relatorios-compras-regras', () => {
  describe('calcularValorUnitarioConvertido', () => {
    it('divide vUnCom pelo fatorConversao e arredonda para 4 casas decimais', () => {
      assert.equal(calcularValorUnitarioConvertido(120, 10), 12);
      assert.equal(calcularValorUnitarioConvertido(100, 3), 33.3333);
      assert.equal(calcularValorUnitarioConvertido(25.5, 1), 25.5);
    });

    it('trata fatorConversao menor ou igual a zero como 1', () => {
      assert.equal(calcularValorUnitarioConvertido(45.12345, 0), 45.1235);
      assert.equal(calcularValorUnitarioConvertido(45.5, -2), 45.5);
    });
  });

  describe('buildHistoricoPrecosProduto', () => {
    it('retorna estrutura vazia quando não há entradas', () => {
      const res = buildHistoricoPrecosProduto([]);
      assert.deepEqual(res.resumo, {
        totalEntradas: 0,
        menorPreco: null,
        maiorPreco: null,
        ultimoPreco: null,
        melhorFornecedorNome: null,
      });
      assert.deepEqual(res.comparativoFornecedores, []);
      assert.deepEqual(res.historicoEntradas, []);
    });

    it('identifica melhor fornecedor, preço médio ponderado e variação percentual entre compras', () => {
      const entradas: EntradaHistoricoPrecoInput[] = [
        // Mais recente: Fornecedor A vendendo caixa com 10 a R$ 220 -> R$ 22,00/UN (+10% vs R$ 20,00)
        {
          itemId: 'i-3',
          xmlImportacaoId: 'xml-3',
          numeroNf: '300',
          serie: '1',
          dataEmissao: '2026-12-05T10:00:00.000Z',
          fornecedorId: 'forn-a',
          fornecedorNome: 'Distribuidora Alpha',
          fornecedorDocumento: '11111111000191',
          codigoFornecedor: 'A-100',
          uCom: 'CX',
          qCom: 2,
          vUnCom: 220,
          vProd: 440,
          fatorConversao: 10,
          quantidadeConvertida: 20,
        },
        // Intermediária: Fornecedor B a R$ 20,00/UN (-20% vs R$ 25,00)
        {
          itemId: 'i-2',
          xmlImportacaoId: 'xml-2',
          numeroNf: '200',
          serie: '1',
          dataEmissao: '2026-11-20T10:00:00.000Z',
          fornecedorId: 'forn-b',
          fornecedorNome: 'Autopecas Beta',
          fornecedorDocumento: '22222222000192',
          codigoFornecedor: 'B-200',
          uCom: 'UN',
          qCom: 10,
          vUnCom: 20,
          vProd: 200,
          fatorConversao: 1,
          quantidadeConvertida: 10,
        },
        // Mais antiga: Fornecedor A a R$ 25,00/UN (primeira compra -> variação null)
        {
          itemId: 'i-1',
          xmlImportacaoId: 'xml-1',
          numeroNf: '100',
          serie: '1',
          dataEmissao: '2026-10-15T10:00:00.000Z',
          fornecedorId: 'forn-a',
          fornecedorNome: 'Distribuidora Alpha',
          fornecedorDocumento: '11111111000191',
          codigoFornecedor: 'A-100',
          uCom: 'UN',
          qCom: 10,
          vUnCom: 25,
          vProd: 250,
          fatorConversao: 1,
          quantidadeConvertida: 10,
        },
      ];

      const res = buildHistoricoPrecosProduto(entradas);

      assert.equal(res.resumo.totalEntradas, 3);
      assert.equal(res.resumo.ultimoPreco, 22);
      assert.equal(res.resumo.menorPreco, 20);
      assert.equal(res.resumo.maiorPreco, 25);
      assert.equal(res.resumo.melhorFornecedorNome, 'Autopecas Beta');

      // Comparativo ordenado por ultimoValorUnitario ASC
      assert.equal(res.comparativoFornecedores.length, 2);
      assert.equal(res.comparativoFornecedores[0].fornecedorId, 'forn-b');
      assert.equal(res.comparativoFornecedores[0].isMelhorPreco, true);
      assert.equal(res.comparativoFornecedores[0].ultimoValorUnitario, 20);

      assert.equal(res.comparativoFornecedores[1].fornecedorId, 'forn-a');
      assert.equal(res.comparativoFornecedores[1].isMelhorPreco, false);
      assert.equal(res.comparativoFornecedores[1].ultimoValorUnitario, 22);
      assert.equal(res.comparativoFornecedores[1].menorValorUnitario, 22);
      assert.equal(res.comparativoFornecedores[1].maiorValorUnitario, 25);
      // Preço médio ponderado Fornecedor A: (440 + 250) / (20 + 10) = 690 / 30 = 23
      assert.equal(res.comparativoFornecedores[1].valorMedioPonderado, 23);
      assert.equal(res.comparativoFornecedores[1].quantidadeTotalComprada, 30);

      // Variações percentuais no histórico
      assert.equal(res.historicoEntradas[0].variacaoPercentual, 10);
      assert.equal(res.historicoEntradas[1].variacaoPercentual, -20);
      assert.equal(res.historicoEntradas[2].variacaoPercentual, null);
    });
  });

  describe('buildRelatorioCompras', () => {
    it('calcula totais gerais, participação percentual por fornecedor e top produtos ordenado', () => {
      const notas: NotaRelatorioInput[] = [
        {
          id: 'n-1',
          numeroNf: '1001',
          serie: '1',
          dataEmissao: '2026-12-01T12:00:00.000Z',
          valorTotal: 750,
          conferidoEm: '2026-12-02T10:00:00.000Z',
          fornecedorId: 'f-1',
          fornecedorNome: 'Fornecedor Um',
          fornecedorDocumento: '11111111000191',
          pedidoId: 'ped-1',
          pedidoNumero: 10,
          itens: [
            {
              id: 'it-1',
              numeroItemXml: 1,
              cProd: 'F1',
              xProd: 'Filtro de Oleo',
              uCom: 'UN',
              qCom: 10,
              vUnCom: 25,
              vProd: 250,
              fatorConversao: 1,
              quantidadeConvertida: 10,
              produtoId: 'p-1',
              produtoCodigoErp: '100',
              produtoMarca: 'TECFIL',
              produtoDescricao: 'FILTRO DE OLEO',
              produtoUnidade: 'UN',
            },
            {
              id: 'it-2',
              numeroItemXml: 2,
              cProd: 'P2',
              xProd: 'Pastilha Freio',
              uCom: 'JG',
              qCom: 5,
              vUnCom: 100,
              vProd: 500,
              fatorConversao: 1,
              quantidadeConvertida: 5,
              produtoId: 'p-2',
              produtoCodigoErp: '200',
              produtoMarca: 'COBREQ',
              produtoDescricao: 'PASTILHA DE FREIO',
              produtoUnidade: 'JG',
            },
          ],
        },
        {
          id: 'n-2',
          numeroNf: '2002',
          serie: '2',
          dataEmissao: '2026-12-04T12:00:00.000Z',
          valorTotal: 250,
          conferidoEm: '2026-12-05T10:00:00.000Z',
          fornecedorId: 'f-2',
          fornecedorNome: 'Fornecedor Dois',
          fornecedorDocumento: '22222222000192',
          pedidoId: null,
          pedidoNumero: null,
          itens: [
            {
              id: 'it-3',
              numeroItemXml: 1,
              cProd: 'F1-B',
              xProd: 'Filtro de Oleo',
              uCom: 'UN',
              qCom: 10,
              vUnCom: 25,
              vProd: 250,
              fatorConversao: 1,
              quantidadeConvertida: 10,
              produtoId: 'p-1',
              produtoCodigoErp: '100',
              produtoMarca: 'TECFIL',
              produtoDescricao: 'FILTRO DE OLEO',
              produtoUnidade: 'UN',
            },
          ],
        },
      ];

      const res = buildRelatorioCompras(notas);

      assert.deepEqual(res.resumoGeral, {
        totalNotas: 2,
        totalItensComprados: 3,
        valorTotalComprado: 1000,
        ticketMedioNota: 500,
        fornecedoresAtendidos: 2,
      });

      assert.equal(res.porFornecedor.length, 2);
      assert.equal(res.porFornecedor[0].fornecedorId, 'f-1');
      assert.equal(res.porFornecedor[0].participacaoPercentual, 75);
      assert.equal(res.porFornecedor[1].fornecedorId, 'f-2');
      assert.equal(res.porFornecedor[1].participacaoPercentual, 25);

      // Ambos produtos somam R$ 500, desempate por quantidadeTotal DESC -> p-1 (20 UN) antes de p-2 (5 JG)
      assert.equal(res.topProdutos.length, 2);
      assert.equal(res.topProdutos[0].produtoId, 'p-1');
      assert.equal(res.topProdutos[0].quantidadeTotal, 20);
      assert.equal(res.topProdutos[0].valorTotal, 500);
      assert.equal(res.topProdutos[0].precoMedioUnitario, 25);
      assert.equal(res.topProdutos[0].totalCompras, 2);

      // Notas ordenadas da mais recente para a mais antiga
      assert.equal(res.notas[0].id, 'n-2');
      assert.equal(res.notas[1].id, 'n-1');
    });
  });

  describe('gerarCsvRelatorioCompras', () => {
    it('gera CSV com BOM UTF-8, separador ";" e escape seguro de aspas e ponto-e-vírgula', () => {
      const csv = gerarCsvRelatorioCompras([
        {
          dataEmissao: '2026-12-05T15:00:00.000Z',
          numeroNf: '12345',
          serie: '1',
          fornecedorNome: 'Auto "Norte"; Pecas LTDA',
          fornecedorDocumento: '11111111000191',
          codigoErp: '00045',
          marca: 'BOSCH',
          produtoDescricao: 'VELA IGNICAO; 4 PONTAS',
          codigoFornecedor: 'V-01',
          quantidadeConvertida: 4,
          unidade: 'UN',
          valorUnitarioConvertido: 18.5,
          valorTotal: 74,
        },
      ]);

      assert.equal(csv.startsWith('\uFEFF'), true);
      const lines = csv.slice(1).split('\r\n');
      assert.equal(lines.length, 2);
      assert.equal(
        lines[0],
        'Data Emissao;NF;Serie;Fornecedor;CNPJ;Codigo ERP;Marca;Produto;Codigo Fornecedor;Qtd Convertida;UN;Valor Unitario;Valor Total',
      );
      assert.equal(
        lines[1],
        '05/12/2026;12345;1;"Auto ""Norte""; Pecas LTDA";11111111000191;00045;BOSCH;"VELA IGNICAO; 4 PONTAS";V-01;4,0000;UN;18,5000;74,00',
      );
    });
  });
});
