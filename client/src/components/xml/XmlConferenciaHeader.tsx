import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  Copy,
  ExternalLink,
  Link2,
  UserPlus,
} from 'lucide-react';
import { XmlStatusBadge } from '@/components/xml/XmlStatusBadge';
import {
  formatCurrencyBr,
  formatDateBr,
  formatDateTimeBr,
  formatDocumento,
} from '@/lib/formatters';
import type { XmlDetalhe } from '@/types/xml';

interface XmlConferenciaHeaderProps {
  xml: XmlDetalhe;
  fornecedorCriadoAviso: boolean;
  isUpdatingPedido: boolean;
  onChangePedido: (pedidoId: string | null) => void;
}

export function XmlConferenciaHeader({
  xml,
  fornecedorCriadoAviso,
  isUpdatingPedido,
  onChangePedido,
}: XmlConferenciaHeaderProps) {
  const [copiedChave, setCopiedChave] = useState(false);

  const isPendente = xml.status === 'PENDENTE_CONFERENCIA';
  const fornecedorNome =
    xml.fornecedor.nomeFantasia || xml.fornecedor.razaoSocial;

  const handleCopyChave = async () => {
    try {
      await navigator.clipboard.writeText(xml.chaveAcesso);
      setCopiedChave(true);
      setTimeout(() => setCopiedChave(false), 2200);
    } catch {
      // ignora falha silenciosa de clipboard
    }
  };

  return (
    <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          to="/xml"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 transition hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Voltar para Notas Importadas</span>
        </Link>

        <div className="flex items-center gap-2">
          <XmlStatusBadge status={xml.status} />
          {xml.conferidoEm && (
            <span className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
              Conferida em {formatDateTimeBr(xml.conferidoEm)}
            </span>
          )}
        </div>
      </div>

      {fornecedorCriadoAviso && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-lg border border-sky-200 bg-sky-50 px-3.5 py-2.5 text-xs font-medium text-sky-900 dark:border-sky-800/70 dark:bg-sky-950/50 dark:text-sky-200"
        >
          <UserPlus className="h-4 w-4 shrink-0 text-sky-600 dark:text-sky-400" aria-hidden="true" />
          <span>
            Fornecedor <strong>{fornecedorNome}</strong> cadastrado automaticamente a
            partir dos dados do emitente da NF-e.
          </span>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-12">
        <div className="space-y-1.5 lg:col-span-7">
          <div className="flex flex-wrap items-baseline gap-2">
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              {fornecedorNome}
            </h2>
            <span className="font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
              {formatDocumento(xml.fornecedor.documento, xml.fornecedor.tipo)}
            </span>
          </div>
          {xml.fornecedor.nomeFantasia &&
            xml.fornecedor.nomeFantasia !== xml.fornecedor.razaoSocial && (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {xml.fornecedor.razaoSocial}
              </p>
            )}

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-xs text-slate-700 dark:text-slate-300">
            <span className="tabular-nums">
              <strong className="text-slate-900 dark:text-slate-100">NF-e:</strong>{' '}
              {xml.numeroNf} / Série {xml.serie}
            </span>
            <span className="tabular-nums">
              <strong className="text-slate-900 dark:text-slate-100">Emissão:</strong>{' '}
              {formatDateBr(xml.dataEmissao)}
            </span>
            <span className="font-mono font-bold text-slate-900 tabular-nums dark:text-slate-100">
              Total: {formatCurrencyBr(xml.valorTotal)}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="truncate rounded-md bg-slate-100 px-2 py-1 font-mono text-[11px] text-slate-600 tabular-nums dark:bg-slate-800 dark:text-slate-300">
              Chave: {xml.chaveAcesso}
            </span>
            <button
              type="button"
              onClick={() => void handleCopyChave()}
              className="inline-flex min-h-7 items-center gap-1 rounded-md border border-slate-200 bg-white px-2 text-[11px] font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              {copiedChave ? (
                <>
                  <Check className="h-3 w-3 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                  <span>Copiada</span>
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" aria-hidden="true" />
                  <span>Copiar chave</span>
                </>
              )}
            </button>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/50 lg:col-span-5">
          <div className="space-y-1.5">
            <label
              htmlFor="xml-pedido-select"
              className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200"
            >
              <Link2 className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" aria-hidden="true" />
              <span>Pedido Vinculado</span>
            </label>

            {isPendente ? (
              <select
                id="xml-pedido-select"
                value={xml.pedidoId ?? ''}
                disabled={isUpdatingPedido}
                onChange={(e) => onChangePedido(e.target.value || null)}
                className="min-h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-900 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              >
                <option value="">
                  Sem pedido — apenas atualizar catálogo/fornecedores
                </option>
                {xml.pedidosDisponiveisFornecedor.map((p) => (
                  <option key={p.id} value={p.id}>
                    Pedido #{p.numero} ({p.status === 'PARCIAL' ? 'Parcial' : 'Aberto'} ·{' '}
                    {p.totalItens} {p.totalItens === 1 ? 'item' : 'itens'} ·{' '}
                    {formatDateBr(p.createdAt)})
                  </option>
                ))}
              </select>
            ) : xml.pedido ? (
              <div className="flex items-center justify-between gap-2 pt-1">
                <span className="font-mono text-sm font-bold text-slate-900 tabular-nums dark:text-slate-100">
                  Pedido #{xml.pedido.numero}
                </span>
                <Link
                  to={`/pedidos/${xml.pedido.id}`}
                  className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  <span>Abrir Pedido</span>
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </Link>
              </div>
            ) : (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Conferida sem pedido vinculado (apenas atualização de fornecedores).
              </p>
            )}
          </div>

          {isPendente && xml.pedido && (
            <div className="mt-2 flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-400">
              <span className="tabular-nums">
                {xml.pedido.itens.length} item(ns) no Pedido #{xml.pedido.numero}
              </span>
              <Link
                to={`/pedidos/${xml.pedido.id}`}
                className="inline-flex items-center gap-1 font-semibold text-amber-700 hover:underline dark:text-amber-400"
              >
                <span>Ver pedido</span>
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </Link>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
