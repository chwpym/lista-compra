import { Prisma, StatusListaCompra, StatusPedido, StatusXmlImportacao } from '@prisma/client';
import { decimalToNumber, normalizeOptionalString } from '../lib/documento';
import { assertEmpresaAtiva } from '../lib/empresa';
import { prisma } from '../lib/prisma';
import { calcularResumoPedido } from './pedidos-regras';

export interface DashboardKpis {
  itensAComprar: number;
  itensUrgentes: number;
  pedidosAbertos: number;
  pedidosParciais: number;
  produtosAbaixoMinimo: number;
  produtosSemCodigoErp: number;
  xmlsPendentes: number;
}

export interface DashboardListaItemDto {
  id: string;
  descricao: string;
  codigo: string | null;
  marca: string | null;
  quantidade: number | null;
  unidade: string;
  urgente: boolean;
  observacao: string | null;
  criadoPorNome: string;
  createdAt: string;
}

export interface DashboardPedidoDto {
  id: string;
  numero: number;
  fornecedorNome: string;
  status: 'ABERTO' | 'PARCIAL';
  totalItens: number;
  itensRecebidos: number;
  percentualRecebido: number;
  valorTotalEstimado: number | null;
  createdAt: string;
}

export interface DashboardResponseDto {
  kpis: DashboardKpis;
  itensRecentesLista: DashboardListaItemDto[];
  pedidosEmAndamento: DashboardPedidoDto[];
}

export interface DashboardListaItemRow {
  id: string;
  codigoLivre: string | null;
  marcaLivre: string | null;
  descricaoLivre: string | null;
  quantidade: Prisma.Decimal | number | null;
  urgente: boolean;
  observacao: string | null;
  createdAt: Date;
  criadoPor: { nome: string };
  produto: {
    codigoErp: string | null;
    codigoFabricante: string | null;
    marca: string | null;
    descricao: string;
    unidade: string;
  } | null;
}

export interface DashboardPedidoRow {
  id: string;
  numero: number;
  status: StatusPedido;
  createdAt: Date;
  fornecedor: {
    nomeFantasia: string | null;
    razaoSocial: string;
  };
  itens: Array<{
    quantidadePedida: Prisma.Decimal | number;
    quantidadeRecebida: Prisma.Decimal | number;
    valorUnitario: Prisma.Decimal | number | null;
    status: Prisma.PedidoItemGetPayload<Record<string, never>>['status'];
  }>;
}

export interface BuildDashboardInput {
  itensAComprar: number;
  itensUrgentes: number;
  pedidosAbertos: number;
  pedidosParciais: number;
  produtosAbaixoMinimoRows: Array<{ total: number }>;
  produtosSemCodigoErp: number;
  xmlsPendentes: number;
  listaRows: DashboardListaItemRow[];
  pedidoRows: DashboardPedidoRow[];
}

/** Serializa um item A_COMPRAR da lista para exibição resumida no dashboard. */
export function serializeDashboardListaItem(row: DashboardListaItemRow): DashboardListaItemDto {
  const descricao =
    normalizeOptionalString(row.produto?.descricao) ??
    normalizeOptionalString(row.descricaoLivre) ??
    normalizeOptionalString(row.codigoLivre) ??
    'Item avulso';

  const codigo =
    normalizeOptionalString(row.produto?.codigoErp) ??
    normalizeOptionalString(row.produto?.codigoFabricante) ??
    normalizeOptionalString(row.codigoLivre);

  const marca =
    normalizeOptionalString(row.produto?.marca) ??
    normalizeOptionalString(row.marcaLivre);

  const unidade = normalizeOptionalString(row.produto?.unidade) ?? 'UN';

  return {
    id: row.id,
    descricao,
    codigo,
    marca,
    quantidade: decimalToNumber(row.quantidade),
    unidade,
    urgente: row.urgente,
    observacao: normalizeOptionalString(row.observacao),
    criadoPorNome: row.criadoPor.nome,
    createdAt: row.createdAt.toISOString(),
  };
}

/** Serializa um pedido ABERTO/PARCIAL com progresso e valor estimado. */
export function serializeDashboardPedido(row: DashboardPedidoRow): DashboardPedidoDto {
  const resumo = calcularResumoPedido(row.itens);
  const fornecedorNome =
    normalizeOptionalString(row.fornecedor.nomeFantasia) ?? row.fornecedor.razaoSocial;

  return {
    id: row.id,
    numero: row.numero,
    fornecedorNome,
    status: row.status === StatusPedido.PARCIAL ? 'PARCIAL' : 'ABERTO',
    totalItens: resumo.totalItens,
    itensRecebidos: resumo.itensRecebidosCompletos,
    percentualRecebido: resumo.percentualRecebido,
    valorTotalEstimado: resumo.valorTotalEstimado,
    createdAt: row.createdAt.toISOString(),
  };
}

/** Consolida os resultados das consultas paralelas no DTO final do dashboard. */
export function buildDashboardResponse(input: BuildDashboardInput): DashboardResponseDto {
  const produtosAbaixoMinimo = Number(input.produtosAbaixoMinimoRows[0]?.total ?? 0);

  return {
    kpis: {
      itensAComprar: input.itensAComprar,
      itensUrgentes: input.itensUrgentes,
      pedidosAbertos: input.pedidosAbertos,
      pedidosParciais: input.pedidosParciais,
      produtosAbaixoMinimo,
      produtosSemCodigoErp: input.produtosSemCodigoErp,
      xmlsPendentes: input.xmlsPendentes,
    },
    itensRecentesLista: input.listaRows.map(serializeDashboardListaItem),
    pedidosEmAndamento: input.pedidoRows.map(serializeDashboardPedido),
  };
}

/** Carrega os KPIs operacionais, urgências e pedidos em andamento de uma empresa. */
export async function obterDashboard(empresaId: string): Promise<DashboardResponseDto> {
  await assertEmpresaAtiva(empresaId);

  const [
    itensAComprar,
    itensUrgentes,
    pedidosAbertos,
    pedidosParciais,
    produtosAbaixoMinimoRows,
    produtosSemCodigoErp,
    xmlsPendentes,
    listaRows,
    pedidoRows,
  ] = await Promise.all([
    prisma.listaCompraItem.count({
      where: { empresaId, status: StatusListaCompra.A_COMPRAR },
    }),
    prisma.listaCompraItem.count({
      where: { empresaId, status: StatusListaCompra.A_COMPRAR, urgente: true },
    }),
    prisma.pedido.count({
      where: { empresaId, status: StatusPedido.ABERTO },
    }),
    prisma.pedido.count({
      where: { empresaId, status: StatusPedido.PARCIAL },
    }),
    prisma.$queryRaw<Array<{ total: number }>>(
      Prisma.sql`
        SELECT COUNT(*)::int AS total
        FROM "produtos" p
        WHERE p."ativo" = true
          AND p."estoqueMinimo" IS NOT NULL
          AND p."estoqueMinimo" > 0
          AND (p."estoqueErp" IS NULL OR p."estoqueErp" <= p."estoqueMinimo")
      `,
    ),
    prisma.produto.count({
      where: { ativo: true, codigoErp: null },
    }),
    prisma.xmlImportacao.count({
      where: { empresaId, status: StatusXmlImportacao.PENDENTE_CONFERENCIA },
    }),
    prisma.listaCompraItem.findMany({
      where: { empresaId, status: StatusListaCompra.A_COMPRAR },
      orderBy: [{ urgente: 'desc' }, { createdAt: 'desc' }],
      take: 6,
      select: {
        id: true,
        codigoLivre: true,
        marcaLivre: true,
        descricaoLivre: true,
        quantidade: true,
        urgente: true,
        observacao: true,
        createdAt: true,
        criadoPor: { select: { nome: true } },
        produto: {
          select: {
            codigoErp: true,
            codigoFabricante: true,
            marca: true,
            descricao: true,
            unidade: true,
          },
        },
      },
    }),
    prisma.pedido.findMany({
      where: {
        empresaId,
        status: { in: [StatusPedido.ABERTO, StatusPedido.PARCIAL] },
      },
      orderBy: [{ createdAt: 'desc' }, { numero: 'desc' }],
      take: 6,
      select: {
        id: true,
        numero: true,
        status: true,
        createdAt: true,
        fornecedor: { select: { nomeFantasia: true, razaoSocial: true } },
        itens: {
          select: {
            quantidadePedida: true,
            quantidadeRecebida: true,
            valorUnitario: true,
            status: true,
          },
        },
      },
    }),
  ]);

  return buildDashboardResponse({
    itensAComprar,
    itensUrgentes,
    pedidosAbertos,
    pedidosParciais,
    produtosAbaixoMinimoRows,
    produtosSemCodigoErp,
    xmlsPendentes,
    listaRows,
    pedidoRows,
  });
}
