import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { escapeLikePattern } from '../lib/sql-search';
import { calcularQuantidadeSugeridaReposicao } from './produtos-reposicao.service';

describe('produtos-reposicao & sql-search', () => {
  it('calcula quantidade sugerida respeitando déficit e mínimo de 1 unidade', () => {
    assert.equal(calcularQuantidadeSugeridaReposicao(10, 3), 7);
    assert.equal(calcularQuantidadeSugeridaReposicao(5, null), 5);
    assert.equal(calcularQuantidadeSugeridaReposicao(5, 5), 1);
    assert.equal(calcularQuantidadeSugeridaReposicao(4, -2), 6);
    assert.equal(calcularQuantidadeSugeridaReposicao(2.5, 1.25), 1.25);
  });

  it('escapa curingas LIKE/ILIKE corretamente', () => {
    assert.equal(escapeLikePattern('100%_teste\\x'), '100\\%\\_teste\\\\x');
  });
});
