import { Link } from 'react-router-dom';
import { ArrowLeft, Ban, Check, Copy, FileCode2, Printer } from 'lucide-react';
import { PedidoStatusBadge } from '@/components/pedidos/PedidoStatusBadges';
import {
  formatCurrencyBr,
  formatDateTimeBr,
  formatDecimalBr,
  formatDocumento,
} from '@/lib/formatters';
import type { PedidoDetalhe } from '@/types/pedidos';

interface PedidoDetalheHeaderProps {
  pedido: PedidoDetalhe;
  fornecedorNome: string;
  copied: boolean;
  onCopyWhatsapp: () => void;
  onPrint: () => void;
  onNavigateXml: () => void;
  onOpenCancel: () => void;
}

export function PedidoDetalheHeader({
  pedido,
  fornecedorNome,
  copied,
  onCopyWhatsapp,
  onPrint,
  onNavigateXml,
  onOpenCancel,
}: PedidoDetalheHeaderProps) {
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
        <Link
          to="/pedidos"
          className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Voltar para Pedidos</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onCopyWhatsapp}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-800 shadow-xs transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                <span>Lista copiada!</span>
              </>
            ) : (
              <>
                <Copy className="h-4 w-4 text-slate-600 dark:text-slate-300" aria-hidden="true" />
                <span>Copiar lista (WhatsApp)</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onPrint}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-800 shadow-xs transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <Printer className="h-4 w-4 text-slate-600 dark:text-slate-300" aria-hidden="true" />
            <span>Imprimir</span>
          </button>

          {pedido.status !== 'CANCELADO' && pedido.status !== 'CONCLUIDO' && (
            <button
              type="button"
              onClick={onNavigateXml}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-brand-600 px-3.5 text-xs font-semibold text-brand-fg shadow-xs transition hover:bg-brand-700 dark:hover:bg-brand-500"
            >
              <FileCode2 className="h-4 w-4" aria-hidden="true" />
              <span>Importar XML para Conferência</span>
            </button>
          )}

          {pedido.podeCancelar && (
            <button
              type="button"
              onClick={onOpenCancel}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 text-xs font-bold text-red-700 transition hover:bg-red-100 dark:border-red-900/70 dark:bg-red-950/50 dark:text-red-300 dark:hover:bg-red-950/80"
            >
              <Ban className="h-4 w-4" aria-hidden="true" />
              <span>Cancelar Pedido</span>
            </button>
          )}
        </div>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 print:border-slate-300 print:bg-white print:text-slate-900">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-xl font-bold text-slate-900 tabular-nums dark:text-slate-100 print:text-slate-900">
                Pedido #{pedido.numero}
              </h2>
              <PedidoStatusBadge status={pedido.status} />
            </div>
            <p className="text-base font-semibold text-slate-800 dark:text-slate-200 print:text-slate-900">
              {fornecedorNome}
            </p>
            <p className="text-xs text-slate-500 tabular-nums dark:text-slate-400 print:text-slate-600">
              {formatDocumento(pedido.fornecedor.documento, pedido.fornecedor.tipo)}
              {pedido.fornecedor.nomeFantasia ? ` • ${pedido.fornecedor.razaoSocial}` : ''}
              {pedido.fornecedor.telefone ? ` • ${pedido.fornecedor.telefone}` : ''}
            </p>
            {pedido.observacao && (
              <p className="mt-2 rounded-lg bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 dark:bg-slate-800/70 dark:text-slate-200 print:bg-slate-50 print:text-slate-800">
                <strong>Observação:</strong> {pedido.observacao}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs dark:border-slate-700 dark:bg-slate-800/70 sm:min-w-[260px] print:border-slate-300 print:bg-slate-50">
            <div>
              <p className="text-slate-500 dark:text-slate-400 print:text-slate-600">Empresa</p>
              <p className="font-semibold text-slate-900 tabular-nums dark:text-slate-100 print:text-slate-900">
                {pedido.empresa.codigoErp}
              </p>
            </div>
            <div>
              <p className="text-slate-500 dark:text-slate-400 print:text-slate-600">Criado por</p>
              <p className="font-semibold text-slate-900 dark:text-slate-100 print:text-slate-900">
                {pedido.criadoPor.nome}
              </p>
            </div>
            <div>
              <p className="text-slate-500 dark:text-slate-400 print:text-slate-600">Emissão</p>
              <p className="font-semibold text-slate-900 tabular-nums dark:text-slate-100 print:text-slate-900">
                {formatDateTimeBr(pedido.createdAt)}
              </p>
            </div>
            <div>
              <p className="text-slate-500 dark:text-slate-400 print:text-slate-600">
                Total estimado
              </p>
              <p className="font-mono font-bold text-slate-900 tabular-nums dark:text-slate-100 print:text-slate-900">
                {pedido.resumo.valorTotalEstimado !== null
                  ? formatCurrencyBr(pedido.resumo.valorTotalEstimado)
                  : '—'}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-4 border-t border-slate-100 pt-4 dark:border-slate-800 print:border-slate-200">
          <div className="mb-1.5 flex items-center justify-between text-xs font-semibold text-slate-600 tabular-nums dark:text-slate-400 print:text-slate-700">
            <span>
              Progresso de recebimento ({pedido.resumo.itensRecebidosCompletos} de{' '}
              {pedido.resumo.totalItens} itens concluídos)
            </span>
            <span>
              {formatDecimalBr(pedido.resumo.totalQuantidadeRecebida, 2)} /{' '}
              {formatDecimalBr(pedido.resumo.totalQuantidadePedida, 2)} (
              {pedido.resumo.percentualRecebido}%)
            </span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800 print:bg-slate-200">
            <div
              className={`h-full rounded-full transition-all ${
                pedido.status === 'CANCELADO'
                  ? 'bg-slate-400 dark:bg-slate-600'
                  : pedido.resumo.percentualRecebido >= 100
                    ? 'bg-emerald-500'
                    : pedido.resumo.percentualRecebido > 0
                      ? 'bg-brand-500'
                      : 'bg-slate-300 dark:bg-slate-700'
              }`}
              style={{ width: `${pedido.resumo.percentualRecebido}%` }}
            />
          </div>
        </div>
      </section>
    </>
  );
}
