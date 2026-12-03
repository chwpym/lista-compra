import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { isValidCnpj, isValidCpf, normalizeEan, onlyDigits } from './documento';

describe('documento utilities', () => {
  it('normaliza dígitos corretamente', () => {
    assert.equal(onlyDigits('12.345.678/0001-95'), '12345678000195');
    assert.equal(onlyDigits('123.456.789-00'), '12345678900');
  });

  it('valida CPF válido e rejeita inválidos ou repetidos', () => {
    assert.equal(isValidCpf('52998224725'), true);
    assert.equal(isValidCpf('529.982.247-25'), true);
    assert.equal(isValidCpf('11111111111'), false);
    assert.equal(isValidCpf('52998224720'), false);
    assert.equal(isValidCpf('123456'), false);
  });

  it('valida CNPJ válido e rejeita inválidos ou repetidos', () => {
    assert.equal(isValidCnpj('11222333000181'), true);
    assert.equal(isValidCnpj('11.222.333/0001-81'), true);
    assert.equal(isValidCnpj('00000000000000'), false);
    assert.equal(isValidCnpj('11222333000180'), false);
    assert.equal(isValidCnpj('112223330001'), false);
  });

  it('normaliza EAN removendo SEM GTIN e vazios', () => {
    assert.equal(normalizeEan('SEM GTIN'), null);
    assert.equal(normalizeEan(' sem gtin '), null);
    assert.equal(normalizeEan('   '), null);
    assert.equal(normalizeEan(' 7891234567890 '), '7891234567890');
  });
});
