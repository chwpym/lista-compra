import { useRef, useState, type DragEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  ExternalLink,
  FileCode2,
  Link2,
  Loader2,
  Upload,
  X,
} from 'lucide-react';
import { ApiError, apiFetch } from '@/lib/api';
import type { PedidoDetalhe } from '@/types/pedidos';
import type { ImportarXmlResponse } from '@/types/xml';

interface XmlUploadCardProps {
  empresaId: string;
  pedidoId: string | null;
  onClearPedido: () => void;
}

interface DuplicadoInfo {
  xmlImportacaoId: string;
  numeroNf: string;
  message: string;
}

export function XmlUploadCard({
  empresaId,
  pedidoId,
  onClearPedido,
}: XmlUploadCardProps) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [isDragging, setIsDragging] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [duplicado, setDuplicado] = useState<DuplicadoInfo | null>(null);

  const pedidoQuery = useQuery({
    queryKey: ['pedido-xml-banner', pedidoId, empresaId],
    queryFn: () =>
      apiFetch<{ pedido: PedidoDetalhe }>(
        `/api/pedidos/${pedidoId}?empresaId=${encodeURIComponent(empresaId)}`,
      ),
    enabled: Boolean(pedidoId && empresaId),
  });

  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append('empresaId', empresaId);
      if (pedidoId) formData.append('pedidoId', pedidoId);
      formData.append('file', file);
      return apiFetch<ImportarXmlResponse>('/api/xml/importar', {
        method: 'POST',
        body: formData,
      });
    },
    onSuccess: (data) => {
      void queryClient.invalidateQueries({ queryKey: ['xml'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      if (pedidoId) {
        void queryClient.invalidateQueries({ queryKey: ['pedido', pedidoId] });
      }
      navigate(`/xml/${data.xml.id}`, {
        state: {
          fornecedorCriadoAutomaticamente: data.fornecedorCriadoAutomaticamente,
        },
      });
    },
    onError: (error) => {
      if (error instanceof ApiError && error.code === 'XML_DUPLICADO') {
        const xmlImportacaoId =
          typeof error.payload?.xmlImportacaoId === 'string'
            ? error.payload.xmlImportacaoId
            : '';
        const numeroNf =
          typeof error.payload?.numeroNf === 'string' ? error.payload.numeroNf : '';
        if (xmlImportacaoId) {
          setDuplicado({ xmlImportacaoId, numeroNf, message: error.message });
          setErrorMsg(null);
          return;
        }
      }
      setDuplicado(null);
      setErrorMsg(
        error instanceof ApiError ? error.message : 'Não foi possível importar o XML.',
      );
    },
  });

  const handleFile = (file: File | null | undefined) => {
    if (!file || !empresaId) return;
    setErrorMsg(null);
    setDuplicado(null);
    if (!file.name.toLowerCase().endsWith('.xml')) {
      setErrorMsg('Selecione um arquivo de NF-e com extensão .xml.');
      return;
    }
    uploadMutation.mutate(file);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    handleFile(event.dataTransfer.files?.[0]);
  };

  const pedidoBanner = pedidoQuery.data?.pedido;
  const fornecedorNome =
    pedidoBanner?.fornecedor.nomeFantasia || pedidoBanner?.fornecedor.razaoSocial;

  return (
    <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-5">
      {pedidoId && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-brand-200 bg-brand-50 px-3.5 py-2.5 text-xs text-brand-700 dark:border-brand-500/30 dark:bg-brand-500/10 dark:text-brand-300">
          <div className="flex items-center gap-2">
            <Link2 className="h-4 w-4 shrink-0 text-brand-600 dark:text-brand-400" aria-hidden="true" />
            <span>
              Importando NF-e vinculada ao{' '}
              <strong className="tabular-nums">
                {pedidoBanner ? `Pedido #${pedidoBanner.numero}` : 'Pedido selecionado'}
              </strong>
              {fornecedorNome ? ` — ${fornecedorNome}` : ''}.
            </span>
          </div>
          <button
            type="button"
            onClick={onClearPedido}
            className="inline-flex min-h-8 items-center gap-1 rounded-md border border-brand-200 bg-white px-2.5 text-xs font-semibold text-brand-700 transition hover:bg-brand-50 dark:border-brand-500/30 dark:bg-slate-900 dark:text-brand-300 dark:hover:bg-brand-500/15"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Importar avulso</span>
          </button>
        </div>
      )}

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed px-4 py-6 text-center transition ${
          isDragging
            ? 'border-brand-500 bg-brand-50/60 dark:border-brand-400 dark:bg-brand-500/15'
            : 'border-slate-300 bg-slate-50/70 hover:border-slate-400 dark:border-slate-700 dark:bg-slate-800/40 dark:hover:border-slate-600'
        }`}
      >
        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-400">
          {uploadMutation.isPending ? (
            <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
          ) : (
            <FileCode2 className="h-5 w-5" aria-hidden="true" />
          )}
        </div>

        <div className="space-y-1">
          <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
            {uploadMutation.isPending
              ? 'Processando XML da NF-e...'
              : 'Arraste o arquivo XML da NF-e aqui ou selecione do computador'}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Aceita arquivos <code>.xml</code> de NF-e (até 10 MB). O fornecedor é cadastrado
            automaticamente se ainda não existir.
          </p>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept=".xml,application/xml,text/xml"
          className="hidden"
          onChange={(e) => {
            handleFile(e.target.files?.[0]);
            e.target.value = '';
          }}
        />

        <button
          type="button"
          disabled={!empresaId || uploadMutation.isPending}
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-brand-600 px-5 text-sm font-semibold text-brand-fg shadow-xs transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60 dark:hover:bg-brand-500"
        >
          <Upload className="h-4 w-4" aria-hidden="true" />
          <span>{uploadMutation.isPending ? 'Importando...' : 'Selecionar XML (.xml)'}</span>
        </button>
      </div>

      {duplicado && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950 dark:border-amber-800/80 dark:bg-amber-950/50 dark:text-amber-200"
        >
          <div className="flex items-start gap-2">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
            <p className="font-medium">{duplicado.message}</p>
          </div>
          <Link
            to={`/xml/${duplicado.xmlImportacaoId}`}
            className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-lg bg-brand-600 px-3.5 text-xs font-semibold text-brand-fg transition hover:bg-brand-700 dark:hover:bg-brand-500"
          >
            <span>Abrir NF já importada</span>
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800 dark:border-red-900/70 dark:bg-red-950/60 dark:text-red-300"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      )}
    </section>
  );
}
