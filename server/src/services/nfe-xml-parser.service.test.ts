import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { AppError } from '../lib/errors';
import { parseNfeXml } from './nfe-xml-parser.service';

const CHAVE = '35261100123456000191550010000123451000123456';

function detXml(n: number, cProd: string, cEan: string, xProd: string, q: string, v: string, t: string) {
  return `<det nItem="${n}"><prod><cProd>${cProd}</cProd><cEAN>${cEan}</cEAN><xProd>${xProd}</xProd>
    <NCM>87083090</NCM><CFOP>5102</CFOP><uCom>CX</uCom><qCom>${q}</qCom><vUnCom>${v}</vUnCom>
    <vProd>${t}</vProd><cEANTrib>${cEan}</cEANTrib></prod><imposto></imposto></det>`;
}

function nfeXml(dets: string, idAttr = `NFe${CHAVE}`): string {
  return `<NFe xmlns="http://www.portalfiscal.inf.br/nfe"><infNFe Id="${idAttr}" versao="4.00">
    <ide><cUF>35</cUF><nNF>0012345</nNF><serie>001</serie><dhEmi>2026-11-30T10:15:00-03:00</dhEmi></ide>
    <emit><CNPJ>00123456000191</CNPJ><xNome>DISTRIBUIDORA EXEMPLO LTDA</xNome><xFant>EXEMPLO PECAS</xFant>
      <enderEmit><xLgr>RUA DAS PECAS</xLgr><nro>100</nro><xCpl>GALPAO 2</xCpl><xBairro>CENTRO</xBairro>
      <xMun>SAO PAULO</xMun><UF>sp</UF><CEP>01001000</CEP><fone>1133334444</fone></enderEmit></emit>
    ${dets}
    <total><ICMSTot><vProd>150.00</vProd><vNF>150.00</vNF></ICMSTot></total>
  </infNFe></NFe>`;
}

describe('nfe-xml-parser.service', () => {
  it('faz parse de NF-e sem nfeProc com 1 único item preservando zeros à esquerda', () => {
    const xml = nfeXml(detXml(1, '0986B00021', 'SEM GTIN', 'PASTILHA FREIO DIANT', '2.0000', '75.0000', '150.00'));
    const nfe = parseNfeXml(Buffer.from(xml, 'utf8'));

    assert.equal(nfe.chaveAcesso, CHAVE);
    assert.equal(nfe.numeroNf, '0012345');
    assert.equal(nfe.serie, '001');
    assert.equal(nfe.valorTotal, 150);
    assert.equal(nfe.dataEmissao.toISOString(), '2026-11-30T13:15:00.000Z');
    assert.equal(nfe.emitente.documento, '00123456000191');
    assert.equal(nfe.emitente.tipo, 'PJ');
    assert.equal(nfe.emitente.cep, '01001000');
    assert.equal(nfe.emitente.uf, 'SP');
    assert.equal(nfe.emitente.nomeFantasia, 'EXEMPLO PECAS');
    assert.equal(nfe.emitente.complemento, 'GALPAO 2');
    assert.equal(nfe.itens.length, 1);
    assert.deepEqual(nfe.itens[0], {
      numeroItemXml: 1,
      cProd: '0986B00021',
      cEan: null,
      xProd: 'PASTILHA FREIO DIANT',
      uCom: 'CX',
      qCom: 2,
      vUnCom: 75,
      vProd: 150,
    });
  });

  it('faz parse de NF-e com nfeProc e múltiplos itens (cProd com pontos e zeros, EAN válido)', () => {
    const dets =
      detXml(1, '04.05.01.21', '7891234567895', 'FILTRO OLEO', '10', '5.5', '55.00') +
      detXml(2, '000123', '', 'JUNTA TAMPA', '1.5000', '63.3333', '95.00');
    const xml = `<?xml version="1.0" encoding="UTF-8"?><nfeProc versao="4.00">${nfeXml(dets)}
      <protNFe><infProt><chNFe>${CHAVE}</chNFe></infProt></protNFe></nfeProc>`;
    const nfe = parseNfeXml(xml);

    assert.equal(nfe.itens.length, 2);
    assert.equal(nfe.itens[0].cProd, '04.05.01.21');
    assert.equal(nfe.itens[0].cEan, '7891234567895');
    assert.equal(nfe.itens[0].qCom, 10);
    assert.equal(nfe.itens[1].cProd, '000123');
    assert.equal(nfe.itens[1].cEan, null);
    assert.equal(nfe.itens[1].vUnCom, 63.3333);
  });

  it('usa chNFe do protNFe como fallback quando o atributo Id é inválido', () => {
    const dets = detXml(1, 'A1', 'SEM GTIN', 'ITEM', '1', '1', '1.00');
    const xml = `<nfeProc>${nfeXml(dets, 'NFeINVALIDO')}<protNFe><infProt><chNFe>${CHAVE}</chNFe></infProt></protNFe></nfeProc>`;
    assert.equal(parseNfeXml(xml).chaveAcesso, CHAVE);
  });

  it('rejeita com 400 XML_INVALIDO quando o arquivo não é NF-e', () => {
    const isInvalid = (err: unknown) =>
      err instanceof AppError && err.statusCode === 400 && err.code === 'XML_INVALIDO';
    assert.throws(() => parseNfeXml('<pedido><numero>1</numero></pedido>'), isInvalid);
    assert.throws(() => parseNfeXml('arquivo de texto qualquer'), isInvalid);
    assert.throws(() => parseNfeXml(nfeXml('')), isInvalid);
  });
});
