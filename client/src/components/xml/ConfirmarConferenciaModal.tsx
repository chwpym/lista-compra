import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import { ModalDialog } from '@/components/ModalDialog';
import { formatDecimalBr } from '@/lib/formatters';
import type { AcaoSaldo, XmlDetalhe } from '@/types/xml';

interface ConfirmarConferenciaModalProps {
  isOpen: boolean;
  xml: XmlDetalhe;
  ignorados: Set<string>;
  isSubmitting: boolean;
  errorMsg: string | null;
  onClose: () => void;
  onConfirm: (decisoesSaldo: Array<{ pedidoItemId: string; acao: AcaoSaldo }>) => void;
}

interface ItemComSaldo {
  pedidoItemId: string;
  descricao: string;
  pedida: number;
  recebidaTotal: number;
  faltam: number;
}

const OPCOES_SALDO: Array<{ value: AcaoSaldo; label: string; hint: string }> = [
  {
    value: 'DEVOLVER_LISTA',
    label: 'Devolver saldo para Lista a Comprar',
    hint: 'Cria novo item A Comprar com o saldo restante',
  },
  {
    value: 'AGUARDAR_NF',
    label: 'Aguardar próxima NF',
    hint: 'Mantém o pedido como Parcial',
  },
  {
    value: 'ENCERRAR',
    label: 'Encerrar saldo restante',
    hint: 'Finaliza o item sem devolver para a lista',
  },
];

export function ConfirmarConferenciaModal({
  isOpen,
  xml,
  ignorados,
  isSubmitting,
  errorMsg,
  onClose,
  onConfirm,
}: ConfirmarConferenciaModalProps) {
  const [decisoes, setDecisoes] = useState<Record<string, AcaoSaldo>>({});

  const analise = useMemo(() => {
    const codigosUnicos = new Set<string>();
    const recebidoPorPedidoItem = new Map<string, number>();
    let itensIgnorados = 0;

    for (const item of xml.itens) {
      if (ignorados.has(item.id) || !item.produtoId) {
        itensIgnorados += 1;
        continue;
      }
      codigosUnicos.add(item.cProd);
      if (item.pedidoItemId) {
        const atual = recebidoPorPedidoItem.get(item.pedidoItemId) ?? 0;
        recebidoPorPedidoItem.set(
          item.pedidoItemId,
          Number((atual + item.quantidadeConvertida).toFixed(4)),
        );
      }
    }

    const itensComSaldo: ItemComSaldo[] = [];
    let itensAtendidosCompletos = 0;

    if (xml.pedido) {
      for (const pi of xml.pedido.itens) {
        if (pi.status !== 'PENDENTE' && pi.status !== 'PARCIAL') continue;
        const recebidoAgora = recebidoPorPedidoItem.get(pi.id) ?? 0;
        const recebidaTotal = Number((pi.quantidadeRecebida + recebidoAgora).toFixed(4));
        const faltam = Number((pi.quantidadePedida - recebidaTotal).toFixed(4));
        if (faltam > 0) {
          itensComSaldo.push({
            pedidoItemId: pi.id,
            descricao: pi.descricaoSnapshot,
            pedida: pi.quantidadePedida,
            recebidaTotal,
            faltam,
          });
        } else {
          itensAtendidosCompletos += 1;
        }
      }
    }

    return {
      totalFornecedores: codigosUnicos.size,
      itensIgnorados,
      itensAtendidosCompletos,
      itensComSaldo,
    };
  }, [xml, ignorados]);

  useEffect(() => {
    if (!isOpen) return;
    const defaults: Record<string, AcaoSaldo> = {};
    for (const item of analise.itensComSaldo) {
      defaults[item.pedidoItemId] = 'DEVOLVER_LISTA';
    }
    setDecisoes(defaults);
  }, [isOpen, analise.itensComSaldo]);

  const handleConfirmClick = () => {
    const payload = analise.itensComSaldo.map((item) => ({
      pedidoItemId: item.pedidoItemId,
      acao: decisoes[item.pedidoItemId] ?? 'DEVOLVER_LISTA',
    }));
    onConfirm(payload);
  };

  return (
    <ModalDialog
      isOpen={isOpen}
      onClose={onClose}
      title="Confirmar Conferência da NF-e"
      subtitle={`NF ${xml.numeroNf} / Série ${xml.serie} · ${xml.fornecedor.nomeFantasia || xml.fornecedor.razaoSocial}`}
      size="lg"
      footer={
        <>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            className="min-h-10 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            Voltar
          </button>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={handleConfirmClick}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-emerald-600 px-5 text-sm font-bold text-white shadow-xs transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            <span>{isSubmitting ? 'Confirmando...' : 'Confirmar Conferência'}</span>
          </button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="grid gap-2.5 sm:grid-cols-3">
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-800/60">
            <p className="text-[11px] font-semibold uppercase text-slate-500 dark:text-slate-400">
              Códigos p/ Fornecedor
            </p>
            <p className="mt-1 font-mono text-lg font-bold text-slate-900 tabular-nums dark:text-slate-100">
              {analise.totalFornecedores}
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-800/60">
            <p className="text-[11px] font-semibold uppercase text-slate-500 dark:text-slate-400">
              Itens Atendidos no Pedido
            </p>
            <p className="mt-1 font-mono text-lg font-bold text-emerald-700 tabular-nums dark:text-emerald-400">
              {xml.pedido ? analise.itensAtendidosCompletos : '—'}
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-800/60">
            <p className="text-[11px] font-semibold uppercase text-slate-500 dark:text-slate-400">
              Itens Ignorados
            </p>
            <p className="mt-1 font-mono text-lg font-bold text-slate-700 tabular-nums dark:text-slate-300">
              {analise.itensIgnorados}
            </p>
          </div>
        </div>

        {analise.itensComSaldo.length > 0 && (
          <div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50/70 p-4 dark:border-amber-800/70 dark:bg-amber-950/30">
            <div className="flex items-start gap-2">
              <AlertTriangle
                className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400"
                aria-hidden="true"
              />
              <div>
                <h4 className="text-xs font-bold text-amber-950 dark:text-amber-200">
                  Recebimento Parcial no Pedido #{xml.pedido?.numero}
                </h4>
                <p className="text-xs text-amber-900/90 dark:text-amber-300">
                  Escolha o destino do saldo faltante para cada item abaixo:
                </p>
              </div>
            </div>

            <div className="space-y-2.5">
              {analise.itensComSaldo.map((item) => {
                const selecionada = decisoes[item.pedidoItemId] ?? 'DEVOLVER_LISTA';
                return (
                  <div
                    key={item.pedidoItemId}
                    className="space-y-2 rounded-lg border border-amber-200/80 bg-white p-3 dark:border-slate-700 dark:bg-slate-900"
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                        {item.descricao}
                      </p>
                      <p className="font-mono text-[11px] font-semibold text-slate-600 tabular-nums dark:text-slate-300">
                        Pedido: {formatDecimalBr(item.pedida, 2)} | Recebido:{' '}
                        {formatDecimalBr(item.recebidaTotal, 2)} |{' '}
                        <span className="font-bold text-amber-700 dark:text-amber-400">
                          Faltam: {formatDecimalBr(item.faltam, 2)}
                        </span>
                      </p>
                    </div>

                    <div className="grid gap-1.5 sm:grid-cols-3">
                      {OPCOES_SALDO.map((op) => {
                        const checked = selecionada === op.value;
                        return (
                          <label
                            key={op.value}
                            className={`flex cursor-pointer items-start gap-2 rounded-lg border p-2 text-xs transition ${
                              checked
                                ? 'border-amber-500 bg-amber-50/80 text-slate-900 dark:border-amber-500 dark:bg-amber-950/40 dark:text-slate-100'
                                : 'border-slate-200 bg-slate-50/50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-300 dark:hover:bg-slate-800'
                            }`}
                          >
                            <input
                              type="radio"
                              name={`saldo-${item.pedidoItemId}`}
                              checked={checked}
                              onChange={() =>
                                setDecisoes((prev) => ({
                                  ...prev,
                                  [item.pedidoItemId]: op.value,
                                }))
                              }
                              className="mt-0.5 accent-amber-500"
                            />
                            <span className="leading-tight">
                              <strong className="block font-semibold">{op.label}</strong>
                              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                                {op.hint}
                              </span>
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {errorMsg && (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700 dark:border-red-900/70 dark:bg-red-950/60 dark:text-red-300"
          >
            {errorMsg}
          </div>
        )}
      </div>
    </ModalDialog>
  );
}
