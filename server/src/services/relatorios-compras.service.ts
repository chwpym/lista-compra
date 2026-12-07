import { StatusXmlImportacao, type Prisma } from '@prisma/client';
import { decimalToNumber, normalizeOptionalString } from '../lib/documento';
import { assertEmpresaAtiva } from '../lib/empresa';
import { AppError } from '../lib/errors';
import { prisma } from '../lib/prisma';
import type { RelatorioComprasQuery } from '../schemas/relatorios.schemas';
import {
  buildHistoricoPrecosProduto,
  buildRelatorioCompras,
  calcularValorUnitarioConvertido,
  gerarCsvRelatorioCompras,
  type HistoricoPrecosProdutoResult,
  type LinhaCsvRelatorioCompras,
  type NotaRelatorioInput,
  type RelatorioComprasResult,
} from './relatorios-compras-regras';

export interface RelatorioPeriodoDto {
  dataInicio: string;
  dataFim: string;
}

export interface RelatorioComprasResponseDto extends RelatorioComprasResult {
  periodo: RelatorioPeriodoDto;
}

const num = (value: Prisma.Decimal | number | null | undefined): number =>
  decimalToNumber(value) ?? 0;

function formatDateYmd(date: Date): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function resolvePeriodo(dataInicio?: string, dataFim?: string): {
  dataInicio: string;
  dataFim: string;
  inicioDate: Date;
  fimDate: Date;
} {
  const hoje = new Date();
  const fimStr = dataFim ?? formatDateYmd(hoje);
  const trintaDiasAtras = new Date(hoje.getTime() - 30 * 24 * 60 * 60 * 1000);
  const inicioStr = dataInicio ?? formatDateYmd(trintaDiasAtras);

  if (inicioStr > fimStr) {
    throw new AppError(
      400,
      'A data inicial deve ser menor ou igual à data final.',
      'PERIODO_INVALIDO',
    );
  }

  return {
    dataInicio: inicioStr,
    dataFim: fimStr,
    inicioDate: new Date(`${inicioStr}T00:00:00.000Z`),
    fimDate: new Date(`${fimStr}T23:59:59.999Z`),
  };
}

/** Retorna histórico de entradas conferidas e comparativo por fornecedor de um produto. */
export async function obterHistoricoPrecosProduto(
  produtoId: string,
  empresaId?: string,
): Promise<HistoricoPrecosProdutoResult> {
  const produto = await prisma.produto.findUnique({
    where: { id: produtoId },
    select: { id: true },
  });
  if (!produto) {
    throw new AppError(404, 'Produto não encontrado.', 'NOT_FOUND');
  }

  if (empresaId) {
    await assertEmpresaAtiva(empresaId);
  }

  const rows = await prisma.xmlImportacaoItem.findMany({
    where: {
      produtoId,
      xmlImportacao: {
        status: StatusXmlImportacao.CONFERIDO,
        ...(empresaId ? { empresaId } : {}),
      },
    },
    orderBy: [{ xmlImportacao: { dataEmissao: 'desc' } }, { createdAt: 'desc' }],
    take: 100,
    select: {
      id: true,
      xmlImportacaoId: true,
      cProd: true,
      uCom: true,
      qCom: true,
      vUnCom: true,
      vProd: true,
      fatorConversao: true,
      quantidadeConvertida: true,
      xmlImportacao: {
        select: {
          numeroNf: true,
          serie: true,
          dataEmissao: true,
          fornecedor: {
            select: {
              id: true,
              razaoSocial: true,
              nomeFantasia: true,
              documento: true,
            },
          },
        },
      },
    },
  });

  return buildHistoricoPrecosProduto(
    rows.map((row) => ({
      itemId: row.id,
      xmlImportacaoId: row.xmlImportacaoId,
      numeroNf: row.xmlImportacao.numeroNf,
      serie: row.xmlImportacao.serie,
      dataEmissao: row.xmlImportacao.dataEmissao,
      fornecedorId: row.xmlImportacao.fornecedor.id,
      fornecedorNome:
        normalizeOptionalString(row.xmlImportacao.fornecedor.nomeFantasia) ??
        row.xmlImportacao.fornecedor.razaoSocial,
      fornecedorDocumento: row.xmlImportacao.fornecedor.documento,
      codigoFornecedor: row.cProd,
      uCom: row.uCom,
      qCom: num(row.qCom),
      vUnCom: num(row.vUnCom),
      vProd: num(row.vProd),
      fatorConversao: num(row.fatorConversao) || 1,
      quantidadeConvertida: num(row.quantidadeConvertida),
    })),
  );
}

async function consultarNotasConferidas(
  empresaId: string,
  query: RelatorioComprasQuery,
): Promise<{ periodo: RelatorioPeriodoDto; notas: NotaRelatorioInput[] }> {
  await assertEmpresaAtiva(empresaId);
  const periodo = resolvePeriodo(query.dataInicio, query.dataFim);
  const termo = normalizeOptionalString(query.q);

  const where: Prisma.XmlImportacaoWhereInput = {
    empresaId,
    status: StatusXmlImportacao.CONFERIDO,
    dataEmissao: {
      gte: periodo.inicioDate,
      lte: periodo.fimDate,
    },
    ...(query.fornecedorId ? { fornecedorId: query.fornecedorId } : {}),
    ...(termo
      ? {
          OR: [
            { numeroNf: { contains: termo, mode: 'insensitive' } },
            { fornecedor: { razaoSocial: { contains: termo, mode: 'insensitive' } } },
            { fornecedor: { nomeFantasia: { contains: termo, mode: 'insensitive' } } },
            { fornecedor: { documento: { contains: termo, mode: 'insensitive' } } },
            {
              itens: {
                some: {
                  OR: [
                    { cProd: { contains: termo, mode: 'insensitive' } },
                    { xProd: { contains: termo, mode: 'insensitive' } },
                    { produto: { codigoErp: { contains: termo, mode: 'insensitive' } } },
                    { produto: { codigoFabricante: { contains: termo, mode: 'insensitive' } } },
                    { produto: { descricao: { contains: termo, mode: 'insensitive' } } },
                    { produto: { marca: { contains: termo, mode: 'insensitive' } } },
                  ],
                },
              },
            },
          ],
        }
      : {}),
  };

  const rows = await prisma.xmlImportacao.findMany({
    where,
    orderBy: [{ dataEmissao: 'desc' }, { createdAt: 'desc' }],
    select: {
      id: true,
      numeroNf: true,
      serie: true,
      dataEmissao: true,
      valorTotal: true,
      conferidoEm: true,
      fornecedor: { select: { id: true, razaoSocial: true, nomeFantasia: true, documento: true } },
      pedido: { select: { id: true, numero: true } },
      itens: {
        orderBy: { numeroItemXml: 'asc' },
        select: {
          id: true,
          numeroItemXml: true,
          cProd: true,
          xProd: true,
          uCom: true,
          qCom: true,
          vUnCom: true,
          vProd: true,
          fatorConversao: true,
          quantidadeConvertida: true,
          produtoId: true,
          produto: { select: { codigoErp: true, marca: true, descricao: true, unidade: true } },
        },
      },
    },
  });

  const notas: NotaRelatorioInput[] = rows.map((row) => ({
    id: row.id,
    numeroNf: row.numeroNf,
    serie: row.serie,
    dataEmissao: row.dataEmissao,
    valorTotal: num(row.valorTotal),
    conferidoEm: row.conferidoEm,
    fornecedorId: row.fornecedor.id,
    fornecedorNome:
      normalizeOptionalString(row.fornecedor.nomeFantasia) ?? row.fornecedor.razaoSocial,
    fornecedorDocumento: row.fornecedor.documento,
    pedidoId: row.pedido?.id ?? null,
    pedidoNumero: row.pedido?.numero ?? null,
    itens: row.itens.map((item) => ({
      id: item.id,
      numeroItemXml: item.numeroItemXml,
      cProd: item.cProd,
      xProd: item.xProd,
      uCom: item.uCom,
      qCom: num(item.qCom),
      vUnCom: num(item.vUnCom),
      vProd: num(item.vProd),
      fatorConversao: num(item.fatorConversao) || 1,
      quantidadeConvertida: num(item.quantidadeConvertida),
      produtoId: item.produtoId,
      produtoCodigoErp: item.produto?.codigoErp ?? null,
      produtoMarca: item.produto?.marca ?? null,
      produtoDescricao: item.produto?.descricao ?? null,
      produtoUnidade: item.produto?.unidade ?? null,
    })),
  }));

  return {
    periodo: { dataInicio: periodo.dataInicio, dataFim: periodo.dataFim },
    notas,
  };
}

/** Gera relatório consolidado de compras por período e fornecedor. */
export async function obterRelatorioCompras(
  empresaId: string,
  query: RelatorioComprasQuery,
): Promise<RelatorioComprasResponseDto> {
  const { periodo, notas } = await consultarNotasConferidas(empresaId, query);
  const consolidado = buildRelatorioCompras(notas);
  return { periodo, ...consolidado };
}

/** Gera arquivo CSV das compras conferidas no período para exportação em Excel. */
export async function exportarCsvRelatorioCompras(
  empresaId: string,
  query: RelatorioComprasQuery,
): Promise<{ filename: string; csv: string }> {
  const { periodo, notas } = await consultarNotasConferidas(empresaId, query);

  const linhas: LinhaCsvRelatorioCompras[] = [];
  for (const nota of notas) {
    for (const item of nota.itens) {
      linhas.push({
        dataEmissao: nota.dataEmissao,
        numeroNf: nota.numeroNf,
        serie: nota.serie,
        fornecedorNome: nota.fornecedorNome,
        fornecedorDocumento: nota.fornecedorDocumento,
        codigoErp: item.produtoCodigoErp,
        marca: item.produtoMarca,
        produtoDescricao: item.produtoDescricao ?? item.xProd,
        codigoFornecedor: item.cProd,
        quantidadeConvertida: item.quantidadeConvertida,
        unidade: item.produtoUnidade ?? item.uCom,
        valorUnitarioConvertido: calcularValorUnitarioConvertido(item.vUnCom, item.fatorConversao),
        valorTotal: item.vProd,
      });
    }
  }

  return {
    filename: `relatorio-compras-${periodo.dataInicio}_a_${periodo.dataFim}.csv`,
    csv: gerarCsvRelatorioCompras(linhas),
  };
}
