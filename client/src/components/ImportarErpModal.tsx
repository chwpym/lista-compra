import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Download, FileSpreadsheet, FileText, Loader2, Upload } from 'lucide-react';
import { ModalDialog } from '@/components/ModalDialog';
import { ApiError, apiFetch } from '@/lib/api';
import type { FormatoImportacaoProdutos, ImportacaoErpResumo } from '@/types/produtos';

interface ImportarErpModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const MAX_FILE_SIZE_BYTES = 15 * 1024 * 1024;

const FORMATO_LABELS: Record<FormatoImportacaoProdutos, string> = {
  TXT_DINAMICO: 'TXT Cadastro Completo',
  TXT_SIMPLIFICADO: 'TXT Estoque Simplificado',
  CSV: 'CSV',
};

export function ImportarErpModal({ isOpen, onClose }: ImportarErpModalProps) {
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [result, setResult] = useState<ImportacaoErpResumo | null>(null);

  const importMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append('file', file);
      return apiFetch<ImportacaoErpResumo>('/api/produtos/importar-erp-txt', {
        method: 'POST',
        body: formData,
      });
    },
    onSuccess: (resumo) => {
      setResult(resumo);
      setErrorMessage(null);
      void queryClient.invalidateQueries({ queryKey: ['produtos'] });
    },
    onError: (error) => {
      setErrorMessage(
        error instanceof ApiError
          ? error.message
          : 'Erro ao processar arquivo de produtos.',
      );
    },
  });

  const handleClose = () => {
    if (importMutation.isPending) return;
    setSelectedFile(null);
    setErrorMessage(null);
    setResult(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    onClose();
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    setErrorMessage(null);
    setResult(null);
    const file = event.target.files?.[0] ?? null;
    if (!file) {
      setSelectedFile(null);
      return;
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      setSelectedFile(null);
      setErrorMessage('O arquivo excede o limite máximo de 15 MB.');
      return;
    }

    setSelectedFile(file);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedFile) {
      setErrorMessage('Selecione um arquivo TXT ou CSV para importar.');
      return;
    }
    importMutation.mutate(selectedFile);
  };

  const isCsvSelected = selectedFile?.name.toLowerCase().endsWith('.csv') ?? false;

  return (
    <ModalDialog
      isOpen={isOpen}
      onClose={handleClose}
      closeOnBackdrop={!importMutation.isPending}
      title="Importar Catálogo de Produtos"
      subtitle="Detecta automaticamente relatórios .TXT do ERP (completo ou simplificado) e planilhas .CSV."
      size="md"
      footer={
        <>
          <button
            type="button"
            disabled={importMutation.isPending}
            onClick={handleClose}
            className="min-h-10 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            {result ? 'Fechar' : 'Cancelar'}
          </button>
          {!result && (
            <button
              type="submit"
              form="importar-erp-form"
              disabled={!selectedFile || importMutation.isPending}
              className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-brand-600 px-5 text-sm font-semibold text-brand-fg shadow-xs transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-55 dark:hover:bg-brand-500"
            >
              {importMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Importando...</span>
                </>
              ) : (
                <>
                  <Upload className="h-4 w-4" aria-hidden="true" />
                  <span>Iniciar Importação</span>
                </>
              )}
            </button>
          )}
        </>
      }
    >
      <form id="importar-erp-form" onSubmit={handleSubmit} className="space-y-4">
        <div className="flex flex-col gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-300 sm:flex-row sm:items-center sm:justify-between">
          <span>
            Preserva campos ausentes no arquivo, produtos avulsos sem código ERP e vínculos de{' '}
            <strong>Fornecedores</strong>.
          </span>
          <a
            href="/api/produtos/modelo-csv"
            download="modelo-produtos.csv"
            className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-bold text-slate-800 transition hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-700"
          >
            <Download className="h-3.5 w-3.5 text-brand-600 dark:text-brand-400" aria-hidden="true" />
            <span>Baixar modelo CSV</span>
          </a>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-700 dark:border-red-900/70 dark:bg-red-950/60 dark:text-red-300"
          >
            {errorMessage}
          </div>
        )}

        {!result ? (
          <label
            htmlFor="erp-txt-file"
            className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 py-8 text-center transition ${
              selectedFile
                ? 'border-brand-400 bg-brand-50/50 dark:border-brand-500/60 dark:bg-brand-500/10'
                : 'border-slate-300 bg-white hover:border-brand-400 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800/50 dark:hover:border-brand-500 dark:hover:bg-slate-800'
            }`}
          >
            <input
              ref={fileInputRef}
              id="erp-txt-file"
              type="file"
              accept=".txt,.csv,text/plain,text/csv"
              disabled={importMutation.isPending}
              onChange={handleFileChange}
              className="sr-only"
            />
            {selectedFile ? (
              <>
                {isCsvSelected ? (
                  <FileSpreadsheet className="h-8 w-8 text-brand-600 dark:text-brand-400" aria-hidden="true" />
                ) : (
                  <FileText className="h-8 w-8 text-brand-600 dark:text-brand-400" aria-hidden="true" />
                )}
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {selectedFile.name}
                </p>
                <p className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
                  {selectedFile.size >= 1024 * 1024
                    ? `${(selectedFile.size / 1024 / 1024).toFixed(2)} MB`
                    : `${(selectedFile.size / 1024).toFixed(1)} KB`}{' '}
                  • Clique para trocar
                </p>
              </>
            ) : (
              <>
                <Upload className="h-8 w-8 text-slate-400 dark:text-slate-500" aria-hidden="true" />
                <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                  Clique para selecionar o arquivo TXT ou CSV
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Formatos .TXT e .CSV (máximo 15 MB)
                </p>
              </>
            )}
          </label>
        ) : (
          <div className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 dark:border-emerald-800/70 dark:bg-emerald-950/40">
            <div className="flex flex-wrap items-center justify-between gap-2 text-emerald-800 dark:text-emerald-300">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
                <p className="text-sm font-bold">Importação concluída com sucesso</p>
              </div>
              <span className="rounded-full border border-emerald-300 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800 dark:border-emerald-700 dark:bg-slate-900 dark:text-emerald-300">
                {FORMATO_LABELS[result.formatoDetectado]}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5 tabular-nums sm:grid-cols-3">
              <div className="rounded-lg border border-emerald-200 bg-white p-2.5 dark:border-emerald-800/60 dark:bg-slate-900">
                <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">Criados</span>
                <span className="text-lg font-bold text-emerald-700 dark:text-emerald-400">{result.criados}</span>
              </div>
              <div className="rounded-lg border border-emerald-200 bg-white p-2.5 dark:border-emerald-800/60 dark:bg-slate-900">
                <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">Atualizados</span>
                <span className="text-lg font-bold text-slate-900 dark:text-slate-100">{result.atualizados}</span>
              </div>
              <div className="rounded-lg border border-emerald-200 bg-white p-2.5 dark:border-emerald-800/60 dark:bg-slate-900">
                <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">Ignorados</span>
                <span className="text-lg font-bold text-amber-700 dark:text-amber-400">{result.ignorados}</span>
              </div>
              <div className="rounded-lg border border-emerald-200 bg-white p-2.5 dark:border-emerald-800/60 dark:bg-slate-900">
                <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">Linhas Lidas</span>
                <span className="text-sm font-bold text-slate-800 dark:text-slate-200">{result.totalLinhasLidas}</span>
              </div>
              <div className="rounded-lg border border-emerald-200 bg-white p-2.5 dark:border-emerald-800/60 dark:bg-slate-900">
                <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">Válidos Únicos</span>
                <span className="text-sm font-bold text-slate-800 dark:text-slate-200">{result.totalValidos}</span>
              </div>
              <div className="rounded-lg border border-emerald-200 bg-white p-2.5 dark:border-emerald-800/60 dark:bg-slate-900">
                <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">Tempo</span>
                <span className="text-sm font-bold text-slate-800 dark:text-slate-200">{result.duracaoMs} ms</span>
              </div>
            </div>
          </div>
        )}
      </form>
    </ModalDialog>
  );
}
