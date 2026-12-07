import { Building2, CircleDollarSign, FileCheck2, Receipt } from 'lucide-react';
import { formatCurrencyBr } from '@/lib/formatters';
import type { RelatorioComprasResumoGeral } from '@/types/relatorios';

interface RelatorioKpiCardsProps {
  resumo: RelatorioComprasResumoGeral;
}

export function RelatorioKpiCards({ resumo }: RelatorioKpiCardsProps) {
  const cards = [
    {
      label: 'Total Comprado',
      value: formatCurrencyBr(resumo.valorTotalComprado),
      detail: `${resumo.totalItensComprados} item(ns) conferido(s)`,
      icon: CircleDollarSign,
      accent: 'text-amber-600 bg-amber-50 dark:bg-amber-950/50 dark:text-amber-400',
    },
    {
      label: 'Notas Conferidas',
      value: String(resumo.totalNotas),
      detail: 'NF-es com entrada confirmada',
      icon: FileCheck2,
      accent: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/50 dark:text-emerald-400',
    },
    {
      label: 'Ticket Médio',
      value: formatCurrencyBr(resumo.ticketMedioNota),
      detail: 'Valor médio por NF-e',
      icon: Receipt,
      accent: 'text-sky-600 bg-sky-50 dark:bg-sky-950/50 dark:text-sky-400',
    },
    {
      label: 'Fornecedores',
      value: String(resumo.fornecedoresAtendidos),
      detail: 'Fornecedores distintos no período',
      icon: Building2,
      accent: 'text-slate-700 bg-slate-100 dark:bg-slate-800 dark:text-slate-300',
    },
  ];

  return (
    <section
      aria-label="Indicadores gerais de compras"
      className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4"
    >
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900 print:border-slate-300 print:shadow-none"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  {card.label}
                </p>
                <p className="mt-1.5 text-2xl font-bold text-slate-900 tabular-nums dark:text-slate-100">
                  {card.value}
                </p>
              </div>
              <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${card.accent}`}>
                <Icon className="h-4 w-4" aria-hidden="true" />
              </div>
            </div>
            <p className="mt-2 text-xs text-slate-500 tabular-nums dark:text-slate-400">
              {card.detail}
            </p>
          </div>
        );
      })}
    </section>
  );
}
