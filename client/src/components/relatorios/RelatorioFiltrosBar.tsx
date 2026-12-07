import { Calendar, Download, Printer, Search } from 'lucide-react';
import {
  FornecedorAutocomplete,
  type SelectedFornecedor,
} from '@/components/FornecedorAutocomplete';

export type PeriodoPreset = '7d' | '30d' | 'mes' | '90d';

interface RelatorioFiltrosBarProps {
  dataInicio: string;
  dataFim: string;
  activePreset: PeriodoPreset | null;
  fornecedor: SelectedFornecedor | null;
  busca: string;
  isExportingCsv: boolean;
  canExport: boolean;
  onSelectPreset: (preset: PeriodoPreset) => void;
  onDataInicioChange: (value: string) => void;
  onDataFimChange: (value: string) => void;
  onFornecedorChange: (fornecedor: SelectedFornecedor | null) => void;
  onBuscaChange: (value: string) => void;
  onExportCsv: () => void;
  onPrint: () => void;
}

const PRESETS: Array<{ id: PeriodoPreset; label: string }> = [
  { id: '7d', label: '7 dias' },
  { id: '30d', label: '30 dias' },
  { id: 'mes', label: 'Este mês' },
  { id: '90d', label: '90 dias' },
];

export function RelatorioFiltrosBar({
  dataInicio,
  dataFim,
  activePreset,
  fornecedor,
  busca,
  isExportingCsv,
  canExport,
  onSelectPreset,
  onDataInicioChange,
  onDataFimChange,
  onFornecedorChange,
  onBuscaChange,
  onExportCsv,
  onPrint,
}: RelatorioFiltrosBarProps) {
  return (
    <section
      aria-label="Filtros do relatório de compras"
      className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900 print:hidden"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 inline-flex items-center gap-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
            <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
            Período:
          </span>
          {PRESETS.map((preset) => {
            const active = activePreset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onSelectPreset(preset.id)}
                className={`min-h-8 rounded-lg px-3 text-xs font-semibold transition ${
                  active
                    ? 'bg-brand-50 text-brand-700 ring-1 ring-brand-200 dark:bg-brand-500/15 dark:text-brand-300 dark:ring-brand-500/30'
                    : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onExportCsv}
            disabled={isExportingCsv || !canExport}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isExportingCsv ? 'Exportando...' : 'Exportar CSV'}</span>
          </button>

          <button
            type="button"
            onClick={onPrint}
            disabled={!canExport}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <Printer className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Imprimir</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
        <div className="md:col-span-2">
          <label
            htmlFor="relatorio-data-inicio"
            className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300"
          >
            Data Início
          </label>
          <input
            id="relatorio-data-inicio"
            type="date"
            value={dataInicio}
            max={dataFim || undefined}
            onChange={(event) => onDataInicioChange(event.target.value)}
            className="min-h-10 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-sm text-slate-900 tabular-nums dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>

        <div className="md:col-span-2">
          <label
            htmlFor="relatorio-data-fim"
            className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300"
          >
            Data Fim
          </label>
          <input
            id="relatorio-data-fim"
            type="date"
            value={dataFim}
            min={dataInicio || undefined}
            onChange={(event) => onDataFimChange(event.target.value)}
            className="min-h-10 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-sm text-slate-900 tabular-nums dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>

        <div className="md:col-span-4">
          <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
            Fornecedor (opcional)
          </span>
          <FornecedorAutocomplete
            value={fornecedor}
            onSelect={onFornecedorChange}
            placeholder="Todos os fornecedores..."
          />
        </div>

        <div className="md:col-span-4">
          <label
            htmlFor="relatorio-busca"
            className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300"
          >
            Buscar peça ou NF
          </label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500"
              aria-hidden="true"
            />
            <input
              id="relatorio-busca"
              type="search"
              value={busca}
              onChange={(event) => onBuscaChange(event.target.value)}
              placeholder="Nº da NF, código, marca ou peça..."
              className="min-h-10 w-full rounded-lg border border-slate-300 bg-white pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
