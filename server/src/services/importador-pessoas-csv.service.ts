import { prisma } from '../lib/prisma';
import {
  decodeCsvBuffer,
  MODELO_PESSOAS_CSV,
  parsePessoasCsvContent,
  type ImportacaoPessoaCsvErro,
  type ParsedPessoaCsvRow,
  type ParsePessoasCsvResult,
} from './importador-pessoas-csv-parser';

export { decodeCsvBuffer, MODELO_PESSOAS_CSV, parsePessoasCsvContent };
export type { ImportacaoPessoaCsvErro, ParsedPessoaCsvRow, ParsePessoasCsvResult };

export interface ImportacaoPessoasCsvResumo {
  totalLinhas: number;
  criados: number;
  atualizados: number;
  ignorados: number;
  erros: ImportacaoPessoaCsvErro[];
}

/** Importa pessoas/fornecedores via CSV realizando upsert por documento sem duplicar registros. */
export async function importarPessoasCsv(buffer: Buffer): Promise<ImportacaoPessoasCsvResumo> {
  const parsed = parsePessoasCsvContent(buffer);
  const erros = [...parsed.erros];
  let criados = 0;
  let atualizados = 0;
  let ignorados = parsed.ignorados;

  if (parsed.validos.length === 0) {
    return { totalLinhas: parsed.totalLinhas, criados, atualizados, ignorados, erros };
  }

  const docs = parsed.validos.map((r) => r.documento);
  const existingRows = await prisma.pessoa.findMany({
    where: { documento: { in: docs } },
    select: { id: true, documento: true },
  });
  const existingByDoc = new Map(existingRows.map((row) => [row.documento, row.id]));

  const codigoErps = parsed.validos
    .map((r) => r.codigoErp)
    .filter((c): c is string => Boolean(c));
  const erpOwners =
    codigoErps.length > 0
      ? await prisma.pessoa.findMany({
          where: { codigoErp: { in: codigoErps } },
          select: { documento: true, codigoErp: true },
        })
      : [];
  const docByCodigoErp = new Map(
    erpOwners
      .filter((o): o is { documento: string; codigoErp: string } => Boolean(o.codigoErp))
      .map((o) => [o.codigoErp, o.documento]),
  );

  for (const row of parsed.validos) {
    if (row.codigoErp) {
      const ownerDoc = docByCodigoErp.get(row.codigoErp);
      if (ownerDoc && ownerDoc !== row.documento) {
        ignorados += 1;
        erros.push({
          linha: row.linha,
          motivo: `Código ERP "${row.codigoErp}" já está vinculado a outro documento.`,
        });
        continue;
      }
      docByCodigoErp.set(row.codigoErp, row.documento);
    }

    const exists = existingByDoc.has(row.documento);
    await prisma.pessoa.upsert({
      where: { documento: row.documento },
      create: {
        codigoErp: row.codigoErp,
        tipo: row.tipo,
        papel: row.papel,
        documento: row.documento,
        razaoSocial: row.razaoSocial,
        nomeFantasia: row.nomeFantasia,
        telefone: row.telefone,
        email: row.email,
        cep: row.cep,
        logradouro: row.logradouro,
        numero: row.numero,
        complemento: row.complemento,
        bairro: row.bairro,
        cidade: row.cidade,
        uf: row.uf,
        ativo: true,
      },
      update: {
        ...(row.codigoErp !== null ? { codigoErp: row.codigoErp } : {}),
        tipo: row.tipo,
        papel: row.papel,
        razaoSocial: row.razaoSocial,
        ...(row.nomeFantasia !== null ? { nomeFantasia: row.nomeFantasia } : {}),
        ...(row.telefone !== null ? { telefone: row.telefone } : {}),
        ...(row.email !== null ? { email: row.email } : {}),
        ...(row.cep !== null ? { cep: row.cep } : {}),
        ...(row.logradouro !== null ? { logradouro: row.logradouro } : {}),
        ...(row.numero !== null ? { numero: row.numero } : {}),
        ...(row.complemento !== null ? { complemento: row.complemento } : {}),
        ...(row.bairro !== null ? { bairro: row.bairro } : {}),
        ...(row.cidade !== null ? { cidade: row.cidade } : {}),
        ...(row.uf !== null ? { uf: row.uf } : {}),
      },
    });

    if (exists) atualizados += 1;
    else criados += 1;
  }

  return { totalLinhas: parsed.totalLinhas, criados, atualizados, ignorados, erros };
}
