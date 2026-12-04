import { Link } from 'react-router-dom';
import { CheckCircle2, ClipboardList, ShoppingCart } from 'lucide-react';
import type { ConfirmarXmlResponse } from '@/types/xml';

export function XmlConferenciaResumoBanner({
  resumo,
}: {
  resumo: ConfirmarXmlResponse;
}) {
  return (
    <section
      role="status"
      className="space-y-3 rounded-xl border border-emerald-300 bg-emerald-50 p-4 shadow-xs dark:border-emerald-800/80 dark:bg-emerald-950/40 sm:p-5"
    >
      <div className="flex items-start gap-2.5">
        <CheckCircle2
          className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400"
          aria-hidden="true"
        />
        <div className="space-y-1">
          <h3 className="text-sm font-bold text-emerald-950 dark:text-emerald-200">
            Conferência concluída com sucesso!
          </h3>
          <p className="text-xs text-emerald-900/90 tabular-nums dark:text-emerald-300">
            {resumo.fornecedoresAtualizados} código(s) de fornecedor atualizado(s)
            {resumo.pedidoStatus ? ` · Pedido atualizado para ${resumo.pedidoStatus}` : ''}
            {resumo.itensRecebidos > 0 ? ` · ${resumo.itensRecebidos} item(ns) recebido(s)` : ''}
            {resumo.itensDevolvidosLista > 0
              ? ` · ${resumo.itensDevolvidosLista} saldo(s) devolvido(s) à Lista a Comprar`
              : ''}
            {resumo.itensAguardando > 0
              ? ` · ${resumo.itensAguardando} aguardando próxima NF`
              : ''}
            .
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {resumo.pedidoId && (
          <Link
            to={`/pedidos/${resumo.pedidoId}`}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 text-xs font-bold text-white transition hover:bg-emerald-600 dark:bg-emerald-600 dark:hover:bg-emerald-500"
          >
            <ShoppingCart className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Abrir Pedido</span>
          </Link>
        )}
        <Link
          to="/lista"
          className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-emerald-300 bg-white px-3.5 text-xs font-bold text-emerald-900 transition hover:bg-emerald-100 dark:border-emerald-700 dark:bg-slate-900 dark:text-emerald-200 dark:hover:bg-emerald-950"
        >
          <ClipboardList className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Ir para Lista a Comprar</span>
        </Link>
      </div>
    </section>
  );
}
