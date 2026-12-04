import { XMLParser } from 'fast-xml-parser';
import { z } from 'zod';
import { normalizeEan, normalizeOptionalString, onlyDigits } from '../lib/documento';
import { AppError } from '../lib/errors';

export interface NfeEmitente {
  documento: string;
  tipo: 'PJ' | 'PF';
  razaoSocial: string;
  nomeFantasia: string | null;
  telefone: string | null;
  cep: string | null;
  logradouro: string | null;
  numero: string | null;
  complemento: string | null;
  bairro: string | null;
  cidade: string | null;
  uf: string | null;
}

export interface NfeItem {
  numeroItemXml: number;
  cProd: string;
  cEan: string | null;
  xProd: string;
  uCom: string;
  qCom: number;
  vUnCom: number;
  vProd: number;
}

export interface NfeParsed {
  chaveAcesso: string;
  numeroNf: string;
  serie: string;
  dataEmissao: Date;
  valorTotal: number;
  emitente: NfeEmitente;
  itens: NfeItem[];
}

/**
 * `parseTagValue: false` mantém TODOS os valores como string, preservando zeros à esquerda
 * em códigos de peça (ex.: 0986B00021), CNPJ, CEP, número e série da NF.
 */
const xmlParser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  parseTagValue: false,
  parseAttributeValue: false,
  removeNSPrefix: true,
  trimValues: true,
  isArray: (tagName: string) => tagName === 'det',
});

const textoOpcional = z.string().optional();

const enderecoSchema = z
  .object({
    xLgr: textoOpcional,
    nro: textoOpcional,
    xCpl: textoOpcional,
    xBairro: textoOpcional,
    xMun: textoOpcional,
    UF: textoOpcional,
    CEP: textoOpcional,
    fone: textoOpcional,
  })
  .partial();

const emitSchema = z.object({
  CNPJ: textoOpcional,
  CPF: textoOpcional,
  xNome: z.string().min(1),
  xFant: textoOpcional,
  enderEmit: enderecoSchema.optional(),
});

const detSchema = z.object({
  '@_nItem': z.string(),
  prod: z.object({
    cProd: z.string().min(1),
    cEAN: textoOpcional,
    xProd: z.string().min(1),
    uCom: z.string(),
    qCom: z.string(),
    vUnCom: z.string(),
    vProd: z.string(),
  }),
});

const infNFeSchema = z.object({
  '@_Id': textoOpcional,
  ide: z.object({
    nNF: z.string().min(1),
    serie: z.string(),
    dhEmi: textoOpcional,
    dEmi: textoOpcional,
  }),
  emit: emitSchema,
  det: z.array(detSchema).min(1),
  total: z.object({ ICMSTot: z.object({ vNF: z.string() }) }),
});

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function getPath(root: unknown, path: string[]): unknown {
  let current: unknown = root;
  for (const key of path) {
    if (!isRecord(current)) return undefined;
    current = current[key];
  }
  return current;
}

function invalidXml(detalhe?: string): AppError {
  const sufixo = detalhe ? ` (${detalhe})` : '';
  return new AppError(400, `O arquivo enviado não é uma NF-e válida${sufixo}.`, 'XML_INVALIDO');
}

export function parseDecimalXml(value: string, campo: string): number {
  const parsed = Number(value.trim());
  if (value.trim() === '' || !Number.isFinite(parsed)) {
    throw invalidXml(`valor numérico inválido em ${campo}`);
  }
  return parsed;
}

function extrairChave(infNFeId: string | undefined, chNFe: unknown): string {
  const candidatoId = infNFeId ? onlyDigits(infNFeId.replace(/^NFe/i, '')) : '';
  if (candidatoId.length === 44) return candidatoId;
  if (typeof chNFe === 'string' && onlyDigits(chNFe).length === 44) return onlyDigits(chNFe);
  throw invalidXml('chave de acesso com 44 dígitos não encontrada');
}

function parseDataEmissao(dhEmi?: string, dEmi?: string): Date {
  const raw = normalizeOptionalString(dhEmi) ?? normalizeOptionalString(dEmi);
  if (!raw) throw invalidXml('data de emissão ausente');
  const iso = /^\d{4}-\d{2}-\d{2}$/.test(raw) ? `${raw}T12:00:00.000Z` : raw;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) throw invalidXml('data de emissão inválida');
  return date;
}

function buildEmitente(emit: z.infer<typeof emitSchema>): NfeEmitente {
  const cnpj = onlyDigits(emit.CNPJ ?? '');
  const cpf = onlyDigits(emit.CPF ?? '');
  if (cnpj.length !== 14 && cpf.length !== 11) {
    throw invalidXml('CNPJ/CPF do emitente ausente');
  }
  const ender = emit.enderEmit ?? {};
  const cep = onlyDigits(ender.CEP ?? '');
  return {
    documento: cnpj.length === 14 ? cnpj : cpf,
    tipo: cnpj.length === 14 ? 'PJ' : 'PF',
    razaoSocial: emit.xNome.trim(),
    nomeFantasia: normalizeOptionalString(emit.xFant),
    telefone: normalizeOptionalString(ender.fone),
    cep: cep.length > 0 ? cep : null,
    logradouro: normalizeOptionalString(ender.xLgr),
    numero: normalizeOptionalString(ender.nro),
    complemento: normalizeOptionalString(ender.xCpl),
    bairro: normalizeOptionalString(ender.xBairro),
    cidade: normalizeOptionalString(ender.xMun),
    uf: normalizeOptionalString(ender.UF)?.toUpperCase() ?? null,
  };
}

/** Faz o parse de um XML de NF-e (com ou sem envelope `<nfeProc>`). */
export function parseNfeXml(input: Buffer | string): NfeParsed {
  const text = (typeof input === 'string' ? input : input.toString('utf8')).replace(/^\uFEFF/, '');
  if (!text.trim().startsWith('<')) throw invalidXml();

  let tree: unknown;
  try {
    tree = xmlParser.parse(text, true);
  } catch {
    throw invalidXml('estrutura XML malformada');
  }

  const infNFeRaw =
    getPath(tree, ['nfeProc', 'NFe', 'infNFe']) ?? getPath(tree, ['NFe', 'infNFe']);
  if (!isRecord(infNFeRaw)) throw invalidXml();

  const parsed = infNFeSchema.safeParse(infNFeRaw);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    throw invalidXml(issue ? `campo ${issue.path.join('.')}` : undefined);
  }
  const inf = parsed.data;

  const chaveAcesso = extrairChave(
    inf['@_Id'],
    getPath(tree, ['nfeProc', 'protNFe', 'infProt', 'chNFe']),
  );

  const itens: NfeItem[] = inf.det.map((det, index) => {
    const numero = Number.parseInt(det['@_nItem'], 10);
    return {
      numeroItemXml: Number.isInteger(numero) && numero > 0 ? numero : index + 1,
      cProd: det.prod.cProd.trim(),
      cEan: normalizeEan(det.prod.cEAN),
      xProd: det.prod.xProd.trim(),
      uCom: det.prod.uCom.trim().toUpperCase() || 'UN',
      qCom: parseDecimalXml(det.prod.qCom, 'qCom'),
      vUnCom: parseDecimalXml(det.prod.vUnCom, 'vUnCom'),
      vProd: parseDecimalXml(det.prod.vProd, 'vProd'),
    };
  });

  return {
    chaveAcesso,
    numeroNf: inf.ide.nNF.trim(),
    serie: inf.ide.serie.trim(),
    dataEmissao: parseDataEmissao(inf.ide.dhEmi, inf.ide.dEmi),
    valorTotal: parseDecimalXml(inf.total.ICMSTot.vNF, 'vNF'),
    emitente: buildEmitente(inf.emit),
    itens,
  };
}
