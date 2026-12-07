import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Award, ExternalLink, FileCode2, RefreshCw, TrendingDown, TrendingUp } from 'lucide-react';
import { useEmpresa } from '@/contexts/EmpresaContext';
import { ApiError, apiFetch } from '@/lib/api';
import { formatCurrencyBr, formatDateBr, formatDecimalBr, formatDocumento } from '@/lib/formatters';
import type { HistoricoPrecosProdutoResponse } from '@/types/relatorios';

interface ProdutoHistoricoPrecosTabProps {
  produtoId: string;
  unidade: string;
  isActive: boolean;
  onNavigate?: () => void;
}

function VariacaoBadge({ variacao }: { variacao: number | null }) {
  if (variacao === null) {
    return <span className="text-xs text-slate-400 tabular-nums dark:text-slate-500">—</span>;
  }
  if (variacao > 0) {
    return (
      <span className="inline-flex items-center gap-0.5 rounded-full border border-red-200 bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-700 tabular-nums dark:border-red-900/70 dark:bg-red-950/50 dark:text-red-300">
        <TrendingUp className="h-3 w-3" aria-hidden="true" />+{formatDecimalBr(variacao, 2)}%
      </span>
    );
  }
  if (variacao < 0) {
    return (
      <span className="inline-flex items-center gap-0.5 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700 tabular-nums dark:border-emerald-900/70 dark:bg-emerald-950/50 dark:text-emerald-300">
        <TrendingDown className="h-3 w-3" aria-hidden="true" />
        {formatDecimalBr(variacao, 2)}%
      </span>
    );
  }
  return (
    <span className="inline-flex rounded-full border border-slate-200 bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600 tabular-nums dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
      0%
    </span>
  );
}

export function ProdutoHistoricoPrecosTab({
  produtoId,
  unidade,
  isActive,
  onNavigate,
}: ProdutoHistoricoPrecosTabProps) {
  const { empresaAtiva } = useEmpresa();
  const empresaId = empresaAtiva?.id ?? '';

  const query = useQuery({
    queryKey: ['produto-historico-precos', produtoId, empresaId],
    queryFn: () => {
      const qs = empresaId ? `?empresaId=${encodeURIComponent(empresaId)}` : '';
      return apiFetch<HistoricoPrecosProdutoResponse>(`/api/produtos/${produtoId}/historico-precos${qs}`);
    },
    enabled: isActive && Boolean(produtoId),
    staleTime: 30_000,
  });

  if (query.isLoading) {
    return (
      <div className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
        Carregando histórico de preços...
      </div>
    );
  }

  if (query.isError) {
    return (
      <div
        role="alert"
        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/70 dark:bg-red-950/60 dark:text-red-300"
      >
        <span>{query.error instanceof ApiError ? query.error.message : 'Erro ao carregar histórico de preços.'}</span>
        <button
          type="button"
          onClick={() => void query.refetch()}
          className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-red-300 bg-white px-3 text-xs font-semibold text-red-700 hover:bg-red-100 dark:border-red-800 dark:bg-red-950 dark:text-red-200"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          Tentar novamente
        </button>
      </div>
    );
  }

  const data = query.data;
  if (!data || data.resumo.totalEntradas === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-6 py-10 text-center dark:border-slate-700 dark:bg-slate-800/40">
        <FileCode2 className="mb-3 h-9 w-9 text-slate-400 dark:text-slate-500" aria-hidden="true" />
        <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
          Nenhuma entrada conferida para este produto
        </p>
        <p className="mt-1 max-w-md text-xs text-slate-500 dark:text-slate-400">
          O histórico e o comparativo por fornecedor são alimentados automaticamente ao conferir XMLs de NF-e vinculados a esta peça.
        </p>
      </div>
    );
  }

  const { resumo, comparativoFornecedores, historicoEntradas } = data;
  const resumoCards = [
    { label: 'Último Preço', value: formatCurrencyBr(resumo.ultimoPreco), cls: 'border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-800/50', valCls: 'text-base text-slate-900 tabular-nums dark:text-slate-100' },
    { label: 'Menor Preço', value: formatCurrencyBr(resumo.menorPreco), cls: 'border-emerald-200 bg-emerald-50/60 dark:border-emerald-900/60 dark:bg-emerald-950/30', valCls: 'text-base text-emerald-800 tabular-nums dark:text-emerald-300' },
    { label: 'Maior Preço', value: formatCurrencyBr(resumo.maiorPreco), cls: 'border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-800/50', valCls: 'text-base text-slate-900 tabular-nums dark:text-slate-100' },
    { label: 'Melhor Fornecedor', value: resumo.melhorFornecedorNome ?? '—', cls: 'border-amber-200 bg-amber-50/60 dark:border-amber-900/60 dark:bg-amber-950/30', valCls: 'truncate text-sm text-slate-900 dark:text-slate-100' },
  ];

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {resumoCards.map((c) => (
          <div key={c.label} className={`rounded-xl border p-3 ${c.cls}`}>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">{c.label}</p>
            <p title={c.value} className={`mt-1 font-bold ${c.valCls}`}>{c.value}</p>
          </div>
        ))}
      </div>

      <section className="space-y-2">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Comparativo por Fornecedor ({comparativoFornecedores.length})
        </h3>
        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
          <table className="w-full min-w-[600px] border-collapse text-left text-xs">
            <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:bg-slate-800/70 dark:text-slate-400">
              <tr>
                <th className="px-3 py-2.5">Fornecedor</th>
                <th className="px-3 py-2.5 text-right">Último Unit.</th>
                <th className="px-3 py-2.5 text-right">Médio Pond.</th>
                <th className="px-3 py-2.5 text-right">Min / Máx</th>
                <th className="px-3 py-2.5 text-right">Qtd ({unidade})</th>
                <th className="px-3 py-2.5 text-right">Últ. Compra</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white dark:divide-slate-800 dark:bg-slate-900">
              {comparativoFornecedores.map((item) => (
                <tr key={item.fornecedorId} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                  <td className="px-3 py-2.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-semibold text-slate-900 dark:text-slate-100">{item.fornecedorNome}</span>
                      {item.isMelhorPreco && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                          <Award className="h-3 w-3" aria-hidden="true" />
                          Menor preço
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                      {formatDocumento(item.documento)} • Cód.: {item.codigoFornecedor}
                    </p>
                  </td>
                  <td className="px-3 py-2.5 text-right font-bold text-slate-900 tabular-nums dark:text-slate-100">
                    {formatCurrencyBr(item.ultimoValorUnitario)}
                  </td>
                  <td className="px-3 py-2.5 text-right text-slate-700 tabular-nums dark:text-slate-300">
                    {formatCurrencyBr(item.valorMedioPonderado)}
                  </td>
                  <td className="px-3 py-2.5 text-right text-slate-600 tabular-nums dark:text-slate-400">
                    {formatCurrencyBr(item.menorValorUnitario)} / {formatCurrencyBr(item.maiorValorUnitario)}
                  </td>
                  <td className="px-3 py-2.5 text-right text-slate-700 tabular-nums dark:text-slate-300">
                    {formatDecimalBr(item.quantidadeTotalComprada)} ({item.totalEntradas}x)
                  </td>
                  <td className="px-3 py-2.5 text-right text-slate-600 tabular-nums dark:text-slate-400">
                    {formatDateBr(item.dataUltimaCompra)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="space-y-2">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Histórico de Entradas NF-e ({historicoEntradas.length})
        </h3>
        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
          <table className="w-full min-w-[600px] border-collapse text-left text-xs">
            <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:bg-slate-800/70 dark:text-slate-400">
              <tr>
                <th className="px-3 py-2.5">Data</th>
                <th className="px-3 py-2.5">NF-e</th>
                <th className="px-3 py-2.5">Fornecedor</th>
                <th className="px-3 py-2.5 text-right">Qtd ({unidade})</th>
                <th className="px-3 py-2.5 text-right">Unit. Conv.</th>
                <th className="px-3 py-2.5 text-right">Variação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white dark:divide-slate-800 dark:bg-slate-900">
              {historicoEntradas.map((entrada) => (
                <tr key={entrada.itemId} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                  <td className="px-3 py-2.5 text-slate-600 tabular-nums dark:text-slate-300">
                    {formatDateBr(entrada.dataEmissao)}
                  </td>
                  <td className="px-3 py-2.5 tabular-nums">
                    <Link
                      to={`/xml/${entrada.xmlImportacaoId}`}
                      onClick={onNavigate}
                      className="inline-flex items-center gap-1 font-semibold text-amber-700 hover:underline dark:text-amber-400"
                    >
                      <span>{entrada.numeroNf}/{entrada.serie}</span>
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </Link>
                  </td>
                  <td className="px-3 py-2.5 font-medium text-slate-800 dark:text-slate-200">
                    {entrada.fornecedorNome}
                  </td>
                  <td className="px-3 py-2.5 text-right text-slate-700 tabular-nums dark:text-slate-300">
                    {formatDecimalBr(entrada.quantidadeConvertida)}
                  </td>
                  <td className="px-3 py-2.5 text-right font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                    {formatCurrencyBr(entrada.valorUnitarioConvertido)}
                  </td>
                  <td className="px-3 py-2.5 text-right">
                    <VariacaoBadge variacao={entrada.variacaoPercentual} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
