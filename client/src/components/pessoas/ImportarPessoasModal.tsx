import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Download, FileSpreadsheet, Loader2, Upload } from 'lucide-react';
import { ModalDialog } from '@/components/ModalDialog';
import { ApiError, apiFetch } from '@/lib/api';
import type { ImportacaoPessoasCsvResumo } from '@/types/pessoas';

interface ImportarPessoasModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const MAX_CSV_SIZE_BYTES = 5 * 1024 * 1024;

export function ImportarPessoasModal({ isOpen, onClose }: ImportarPessoasModalProps) {
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [result, setResult] = useState<ImportacaoPessoasCsvResumo | null>(null);

  const importMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append('file', file);
      return apiFetch<ImportacaoPessoasCsvResumo>('/api/pessoas/importar-csv', {
        method: 'POST',
        body: formData,
      });
    },
    onSuccess: (resumo) => {
      setResult(resumo);
      setErrorMessage(null);
      void queryClient.invalidateQueries({ queryKey: ['pessoas'] });
      void queryClient.invalidateQueries({ queryKey: ['fornecedores-autocomplete'] });
    },
    onError: (error) => {
      setErrorMessage(
        error instanceof ApiError ? error.message : 'Erro ao processar o arquivo CSV.',
      );
    },
  });

  const handleClose = () => {
    if (importMutation.isPending) return;
    setSelectedFile(null);
    setErrorMessage(null);
    setResult(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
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
    if (file.size > MAX_CSV_SIZE_BYTES) {
      setSelectedFile(null);
      setErrorMessage('O arquivo CSV excede o limite máximo de 5 MB.');
      return;
    }
    setSelectedFile(file);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedFile) {
      setErrorMessage('Selecione um arquivo CSV para importar.');
      return;
    }
    importMutation.mutate(selectedFile);
  };

  return (
    <ModalDialog
      isOpen={isOpen}
      onClose={handleClose}
      closeOnBackdrop={!importMutation.isPending}
      title="Importar Fornecedores / Pessoas (CSV)"
      subtitle="Aceita separador ponto-e-vírgula (;) ou vírgula (,), codificação UTF-8 ou Windows-1252."
      size="lg"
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
              form="importar-pessoas-csv-form"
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
      <form id="importar-pessoas-csv-form" onSubmit={handleSubmit} className="space-y-4">
        <div className="flex flex-col gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-3 text-xs text-slate-600 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-300 sm:flex-row sm:items-center sm:justify-between">
          <span>
            Obrigatórias: <strong>documento</strong> e <strong>razao_social</strong>. Demais
            colunas opcionais são atualizadas por CPF/CNPJ.
          </span>
          <a
            href="/api/pessoas/modelo-csv"
            download="modelo-fornecedores.csv"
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
            htmlFor="pessoas-csv-file"
            className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 py-8 text-center transition ${
              selectedFile
                ? 'border-brand-400 bg-brand-50/50 dark:border-brand-500/60 dark:bg-brand-500/10'
                : 'border-slate-300 bg-white hover:border-brand-400 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800/50 dark:hover:border-brand-500 dark:hover:bg-slate-800'
            }`}
          >
            <input
              ref={fileInputRef}
              id="pessoas-csv-file"
              type="file"
              accept=".csv,text/csv"
              disabled={importMutation.isPending}
              onChange={handleFileChange}
              className="sr-only"
            />
            {selectedFile ? (
              <>
                <FileSpreadsheet className="h-8 w-8 text-brand-600 dark:text-brand-400" aria-hidden="true" />
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {selectedFile.name}
                </p>
                <p className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
                  {(selectedFile.size / 1024).toFixed(1)} KB • Clique para trocar
                </p>
              </>
            ) : (
              <>
                <Upload className="h-8 w-8 text-slate-400 dark:text-slate-500" aria-hidden="true" />
                <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                  Clique para selecionar o arquivo CSV
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">Formato .CSV (máximo 5 MB)</p>
              </>
            )}
          </label>
        ) : (
          <div className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 dark:border-emerald-800/70 dark:bg-emerald-950/40">
            <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300">
              <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
              <p className="text-sm font-bold">Importação CSV finalizada</p>
            </div>

            <div className="grid grid-cols-2 gap-2.5 tabular-nums sm:grid-cols-4">
              <div className="rounded-lg border border-emerald-200 bg-white p-2.5 dark:border-emerald-800/60 dark:bg-slate-900">
                <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Total Linhas
                </span>
                <span className="text-lg font-bold text-slate-900 dark:text-slate-100">
                  {result.totalLinhas}
                </span>
              </div>
              <div className="rounded-lg border border-emerald-200 bg-white p-2.5 dark:border-emerald-800/60 dark:bg-slate-900">
                <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Criados
                </span>
                <span className="text-lg font-bold text-emerald-700 dark:text-emerald-400">
                  {result.criados}
                </span>
              </div>
              <div className="rounded-lg border border-emerald-200 bg-white p-2.5 dark:border-emerald-800/60 dark:bg-slate-900">
                <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Atualizados
                </span>
                <span className="text-lg font-bold text-sky-700 dark:text-sky-400">
                  {result.atualizados}
                </span>
              </div>
              <div className="rounded-lg border border-emerald-200 bg-white p-2.5 dark:border-emerald-800/60 dark:bg-slate-900">
                <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Ignorados
                </span>
                <span className="text-lg font-bold text-amber-700 dark:text-amber-400">
                  {result.ignorados}
                </span>
              </div>
            </div>

            {result.erros.length > 0 && (
              <div className="rounded-lg border border-amber-200 bg-white p-3 dark:border-amber-800/60 dark:bg-slate-900">
                <p className="mb-1.5 text-xs font-bold text-amber-800 dark:text-amber-300">
                  Linhas ignoradas ({result.erros.length}):
                </p>
                <ul className="max-h-40 space-y-1 overflow-y-auto text-xs text-slate-700 dark:text-slate-300">
                  {result.erros.map((err, idx) => (
                    <li key={`${err.linha}-${idx}`} className="tabular-nums">
                      <strong>Linha {err.linha}:</strong> {err.motivo}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </form>
    </ModalDialog>
  );
}
