import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { BarChart3, FileCode2, RefreshCw } from 'lucide-react';
import type { SelectedFornecedor } from '@/components/FornecedorAutocomplete';
import {
  RelatorioFiltrosBar,
  type PeriodoPreset,
} from '@/components/relatorios/RelatorioFiltrosBar';
import { RelatorioKpiCards } from '@/components/relatorios/RelatorioKpiCards';
import { RelatorioNotasTable } from '@/components/relatorios/RelatorioNotasTable';
import { RelatorioPorFornecedorTable } from '@/components/relatorios/RelatorioPorFornecedorTable';
import { RelatorioTopProdutosTable } from '@/components/relatorios/RelatorioTopProdutosTable';
import { useEmpresa } from '@/contexts/EmpresaContext';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { ApiError, apiFetch } from '@/lib/api';
import { formatDateBr } from '@/lib/formatters';
import type { RelatorioComprasResponse } from '@/types/relatorios';

function formatYmd(date: Date): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function getPresetDates(preset: PeriodoPreset): { dataInicio: string; dataFim: string } {
  const hoje = new Date();
  const dataFim = formatYmd(hoje);
  if (preset === 'mes') {
    const inicioMes = new Date(hoje.getFullYear(), hoje.getMonth(), 1);
    return { dataInicio: formatYmd(inicioMes), dataFim };
  }
  const dias = preset === '7d' ? 7 : preset === '90d' ? 90 : 30;
  const inicio = new Date(hoje.getTime() - dias * 24 * 60 * 60 * 1000);
  return { dataInicio: formatYmd(inicio), dataFim };
}

export function RelatoriosPage() {
  const { empresaAtiva } = useEmpresa();
  const empresaId = empresaAtiva?.id ?? '';

  const initialDates = useMemo(() => getPresetDates('30d'), []);
  const [dataInicio, setDataInicio] = useState(initialDates.dataInicio);
  const [dataFim, setDataFim] = useState(initialDates.dataFim);
  const [activePreset, setActivePreset] = useState<PeriodoPreset | null>('30d');
  const [fornecedor, setFornecedor] = useState<SelectedFornecedor | null>(null);
  const [busca, setBusca] = useState('');
  const [isExportingCsv, setIsExportingCsv] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  const debouncedBusca = useDebouncedValue(busca, 300);
  const periodoValido = Boolean(dataInicio && dataFim && dataInicio <= dataFim);

  const buildQueryParams = () => {
    const params = new URLSearchParams({
      empresaId,
      dataInicio,
      dataFim,
    });
    if (fornecedor) params.set('fornecedorId', fornecedor.id);
    if (debouncedBusca.trim()) params.set('q', debouncedBusca.trim());
    return params;
  };

  const relatorioQuery = useQuery({
    queryKey: [
      'relatorio-compras',
      empresaId,
      dataInicio,
      dataFim,
      fornecedor?.id ?? '',
      debouncedBusca.trim(),
    ],
    queryFn: () =>
      apiFetch<RelatorioComprasResponse>(
        `/api/relatorios/compras?${buildQueryParams().toString()}`,
      ),
    enabled: Boolean(empresaId) && periodoValido,
    staleTime: 30_000,
  });

  const handleSelectPreset = (preset: PeriodoPreset) => {
    const next = getPresetDates(preset);
    setDataInicio(next.dataInicio);
    setDataFim(next.dataFim);
    setActivePreset(preset);
    setExportError(null);
  };

  const handleExportCsv = async () => {
    if (!empresaId || !periodoValido) return;
    setIsExportingCsv(true);
    setExportError(null);
    try {
      const url = `/api/relatorios/compras/csv?${buildQueryParams().toString()}`;
      const response = await fetch(url, { credentials: 'include' });
      if (!response.ok) {
        throw new Error(`Falha ao exportar CSV (${response.status})`);
      }
      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = `relatorio-compras-${dataInicio}_a_${dataFim}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(objectUrl);
    } catch (error) {
      setExportError(
        error instanceof Error ? error.message : 'Não foi possível exportar o arquivo CSV.',
      );
    } finally {
      setIsExportingCsv(false);
    }
  };

  const data = relatorioQuery.data;
  const hasNotas = Boolean(data && data.resumoGeral.totalNotas > 0);

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-brand-600 dark:text-brand-400" aria-hidden="true" />
            <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              Relatório de Compras
            </h1>
          </div>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Consolidado de NF-es conferidas por período, fornecedor e peças compradas.
          </p>
          <p className="mt-1 hidden text-xs text-slate-600 tabular-nums print:block">
            {empresaAtiva ? `${empresaAtiva.codigoErp} — ${empresaAtiva.razaoSocial} • ` : ''}
            Período: {formatDateBr(`${dataInicio}T12:00:00`)} a {formatDateBr(`${dataFim}T12:00:00`)}
            {fornecedor ? ` • Fornecedor: ${fornecedor.nomeFantasia || fornecedor.razaoSocial}` : ''}
          </p>
        </div>
      </header>

      <RelatorioFiltrosBar
        dataInicio={dataInicio}
        dataFim={dataFim}
        activePreset={activePreset}
        fornecedor={fornecedor}
        busca={busca}
        isExportingCsv={isExportingCsv}
        canExport={periodoValido && hasNotas}
        onSelectPreset={handleSelectPreset}
        onDataInicioChange={(value) => {
          setDataInicio(value);
          setActivePreset(null);
        }}
        onDataFimChange={(value) => {
          setDataFim(value);
          setActivePreset(null);
        }}
        onFornecedorChange={setFornecedor}
        onBuscaChange={setBusca}
        onExportCsv={() => void handleExportCsv()}
        onPrint={() => window.print()}
      />

      {!periodoValido && (
        <div
          role="alert"
          className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-800 dark:border-amber-900/70 dark:bg-amber-950/50 dark:text-amber-300"
        >
          A data inicial deve ser menor ou igual à data final.
        </div>
      )}

      {exportError && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:border-red-900/70 dark:bg-red-950/60 dark:text-red-300"
        >
          {exportError}
        </div>
      )}

      {relatorioQuery.isError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:border-red-900/70 dark:bg-red-950/60 dark:text-red-300"
        >
          <span>
            {relatorioQuery.error instanceof ApiError
              ? relatorioQuery.error.message
              : 'Não foi possível carregar o relatório de compras.'}
          </span>
          <button
            type="button"
            onClick={() => void relatorioQuery.refetch()}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-red-300 bg-white px-3 text-xs font-semibold text-red-700 transition hover:bg-red-100 dark:border-red-800 dark:bg-red-950 dark:text-red-200"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Tentar novamente
          </button>
        </div>
      )}

      {relatorioQuery.isLoading ? (
        <div className="rounded-2xl border border-slate-200 bg-white px-6 py-14 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
          Carregando relatório de compras...
        </div>
      ) : data && !hasNotas ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center dark:border-slate-700 dark:bg-slate-900">
          <FileCode2 className="mb-3 h-10 w-10 text-slate-400 dark:text-slate-500" aria-hidden="true" />
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Nenhuma NF-e conferida neste período
          </h2>
          <p className="mt-1 max-w-md text-sm text-slate-500 dark:text-slate-400">
            Ajuste as datas ou filtros acima, ou importe e confira arquivos XML de NF-e para
            alimentar os indicadores de compras.
          </p>
          <Link
            to="/xml"
            className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-lg bg-brand-600 px-4 text-sm font-semibold text-brand-fg shadow-xs transition hover:bg-brand-700 dark:hover:bg-brand-500 print:hidden"
          >
            <FileCode2 className="h-4 w-4" aria-hidden="true" />
            Ir para Importar XML
          </Link>
        </div>
      ) : data ? (
        <div className="space-y-5">
          <RelatorioKpiCards resumo={data.resumoGeral} />
          <RelatorioPorFornecedorTable items={data.porFornecedor} />
          <RelatorioTopProdutosTable items={data.topProdutos} />
          <RelatorioNotasTable notas={data.notas} />
        </div>
      ) : null}
    </div>
  );
}
