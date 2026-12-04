import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  autoVincularPedidoItens,
  classificarItemPersistido,
  sugerirVinculoItem,
  type MatchContexto,
} from './xml-matching.service';

const ctx: MatchContexto = {
  vinculos: [{ produtoId: 'prod-vinc', codigoFornecedor: '0986B00021', fatorConversao: 12 }],
  produtos: [
    { id: 'prod-ean', ean: '7891234567895', codigoFabricante: 'X-1', codigoErp: '100', ativo: true },
    { id: 'prod-fab', ean: null, codigoFabricante: 'hf-123 ', codigoErp: '200', ativo: true },
    { id: 'prod-erp', ean: null, codigoFabricante: null, codigoErp: '5010', ativo: true },
    { id: 'prod-inativo', ean: '7890000000001', codigoFabricante: 'INAT', codigoErp: null, ativo: false },
  ],
};

describe('xml-matching.service', () => {
  it('Nível 1: EXATO_FORNECEDOR por (fornecedorId, cProd) com fator de conversão', () => {
    const r = sugerirVinculoItem({ cProd: '0986B00021', cEan: '7891234567895' }, ctx);
    assert.equal(r.matchTipo, 'EXATO_FORNECEDOR');
    assert.equal(r.produtoId, 'prod-vinc');
    assert.equal(r.fatorConversao, 12);
    assert.equal(r.sugestaoProdutoId, null);
  });

  it('Nível 1 não confunde códigos sem zeros à esquerda', () => {
    const r = sugerirVinculoItem({ cProd: '986B00021', cEan: null }, ctx);
    assert.notEqual(r.matchTipo, 'EXATO_FORNECEDOR');
  });

  it('Nível 2: SUGESTAO_EAN sem vincular silenciosamente', () => {
    const r = sugerirVinculoItem({ cProd: 'QUALQUER', cEan: '7891234567895' }, ctx);
    assert.equal(r.matchTipo, 'SUGESTAO_EAN');
    assert.equal(r.produtoId, null);
    assert.equal(r.sugestaoProdutoId, 'prod-ean');
    assert.equal(r.origemSugestao, 'EAN');
  });

  it('Nível 2: SUGESTAO_CODIGO por código fabricante (case-insensitive/trim) ou código ERP', () => {
    const fab = sugerirVinculoItem({ cProd: ' HF-123', cEan: null }, ctx);
    assert.equal(fab.matchTipo, 'SUGESTAO_CODIGO');
    assert.equal(fab.sugestaoProdutoId, 'prod-fab');

    const erp = sugerirVinculoItem({ cProd: '5010', cEan: null }, ctx);
    assert.equal(erp.matchTipo, 'SUGESTAO_CODIGO');
    assert.equal(erp.sugestaoProdutoId, 'prod-erp');
  });

  it('Nível 3: SEM_VINCULO quando nada casa (ignora produtos inativos)', () => {
    const r = sugerirVinculoItem({ cProd: 'INAT', cEan: '7890000000001' }, ctx);
    assert.equal(r.matchTipo, 'SEM_VINCULO');
    assert.equal(r.produtoId, null);
    assert.equal(r.sugestaoProdutoId, null);
  });

  it('classifica item persistido como MANUAL quando o produto difere do vínculo do fornecedor', () => {
    const exato = classificarItemPersistido({ cProd: '0986B00021', cEan: null, produtoId: 'prod-vinc' }, ctx);
    assert.equal(exato.matchTipo, 'EXATO_FORNECEDOR');
    const manual = classificarItemPersistido({ cProd: 'NOVO', cEan: null, produtoId: 'prod-erp' }, ctx);
    assert.equal(manual.matchTipo, 'MANUAL');
  });

  it('auto-vincula itens do pedido pelo produto, preferindo os que ainda têm saldo', () => {
    const result = autoVincularPedidoItens(
      [
        { chave: 'x1', produtoId: 'p1', quantidadeConvertida: 5 },
        { chave: 'x2', produtoId: 'p1', quantidadeConvertida: 3 },
        { chave: 'x3', produtoId: null, quantidadeConvertida: 1 },
        { chave: 'x4', produtoId: 'p9', quantidadeConvertida: 1 },
      ],
      [
        { id: 'pi-cheio', produtoId: 'p1', quantidadePedida: 2, quantidadeRecebida: 2 },
        { id: 'pi-a', produtoId: 'p1', quantidadePedida: 5, quantidadeRecebida: 0 },
        { id: 'pi-b', produtoId: 'p1', quantidadePedida: 3, quantidadeRecebida: 0 },
      ],
    );
    assert.equal(result.get('x1'), 'pi-a');
    assert.equal(result.get('x2'), 'pi-b');
    assert.equal(result.get('x3'), null);
    assert.equal(result.get('x4'), null);
  });
});
