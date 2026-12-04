import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { PapelPessoa, TipoPessoa } from '@prisma/client';
import { AppError } from '../lib/errors';
import {
  decodeCsvBuffer,
  parsePessoasCsvContent,
} from './importador-pessoas-csv.service';

describe('importador-pessoas-csv.service', () => {
  it('faz parse com separador ponto-e-vírgula, infere tipo e ignora linhas vazias', () => {
    const csv = [
      'codigo_erp;documento;razao_social;nome_fantasia;telefone;email;cep;cidade;uf',
      'F001;11.222.333/0001-81;DISTRIBUIDORA ALPHA LTDA;ALPHA PECAS;(11) 99999-0000;contato@alpha.com;01001-000;Sao Paulo;sp',
      '',
      'F002;52998224725;MARIA DA SILVA;;;maria@exemplo.com;;;',
    ].join('\r\n');

    const res = parsePessoasCsvContent(csv);

    assert.equal(res.totalLinhas, 2);
    assert.equal(res.ignorados, 0);
    assert.equal(res.erros.length, 0);
    assert.equal(res.validos.length, 2);

    assert.equal(res.validos[0].codigoErp, 'F001');
    assert.equal(res.validos[0].tipo, TipoPessoa.PJ);
    assert.equal(res.validos[0].papel, PapelPessoa.FORNECEDOR);
    assert.equal(res.validos[0].documento, '11222333000181');
    assert.equal(res.validos[0].cep, '01001000');
    assert.equal(res.validos[0].uf, 'SP');

    assert.equal(res.validos[1].tipo, TipoPessoa.PF);
    assert.equal(res.validos[1].documento, '52998224725');
  });

  it('aceita separador vírgula e campos entre aspas', () => {
    const csv = [
      'tipo,papel,documento,razao_social,nome_fantasia',
      'PJ,AMBOS,11222333000181,"COMERCIO DE PECAS, FILTROS E ACESSORIOS LTDA","AUTO ""CENTER"" SUL"',
    ].join('\n');

    const res = parsePessoasCsvContent(csv);
    assert.equal(res.validos.length, 1);
    assert.equal(res.validos[0].papel, PapelPessoa.AMBOS);
    assert.equal(res.validos[0].razaoSocial, 'COMERCIO DE PECAS, FILTROS E ACESSORIOS LTDA');
    assert.equal(res.validos[0].nomeFantasia, 'AUTO "CENTER" SUL');
  });

  it('decodifica acentuação Windows-1252 corretamente', () => {
    const win1252Buffer = Buffer.from(
      'documento;razao_social;cidade;uf\r\n11222333000181;AUTO PEÇAS UNIÃO LTDA;SÃO PAULO;SP',
      'latin1',
    );
    const decoded = decodeCsvBuffer(win1252Buffer);
    assert.ok(decoded.includes('AUTO PEÇAS UNIÃO LTDA'));

    const res = parsePessoasCsvContent(win1252Buffer);
    assert.equal(res.validos.length, 1);
    assert.equal(res.validos[0].razaoSocial, 'AUTO PEÇAS UNIÃO LTDA');
    assert.equal(res.validos[0].cidade, 'SÃO PAULO');
  });

  it('rejeita CPF/CNPJ inválido e deduplica documentos repetidos no mesmo CSV', () => {
    const csv = [
      'documento;razao_social;cep;uf',
      '11222333000181;FORNECEDOR VALIDO 1;01001000;SP',
      '12345678000100;CNPJ INVALIDO;01001000;SP',
      '11222333000181;FORNECEDOR DUPLICADO;01001000;SP',
      '11111111111;CPF REPETIDO;01001000;SP',
    ].join('\n');

    const res = parsePessoasCsvContent(csv);
    assert.equal(res.totalLinhas, 4);
    assert.equal(res.validos.length, 1);
    assert.equal(res.ignorados, 3);
    assert.equal(res.erros.length, 3);
    assert.equal(res.validos[0].razaoSocial, 'FORNECEDOR VALIDO 1');
  });

  it('lança erro 400 quando faltam colunas obrigatórias', () => {
    assert.throws(
      () => parsePessoasCsvContent('nome;telefone\nFornecedor A;11999999999'),
      (err: unknown) => err instanceof AppError && err.statusCode === 400,
    );
  });
});
