import { useEffect, useState } from 'react';
import {
  Ban,
  CheckCircle2,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Unlink,
} from 'lucide-react';
import { formatDecimalBr } from '@/lib/formatters';
import type { XmlItemDetalhe, XmlPedidoItemDetalhe } from '@/types/xml';

export interface XmlDeParaRowActions {
  onAceitarSugestao: (item: XmlItemDetalhe) => void;
  onAbrirSelecionar: (item: XmlItemDetalhe) => void;
  onAbrirCadastrar: (item: XmlItemDetalhe) => void;
  onRemoverVinculo: (item: XmlItemDetalhe) => void;
  onToggleIgnorar: (itemId: string) => void;
  onChangeFator: (item: XmlItemDetalhe, fator: number) => void;
  onChangePedidoItem: (item: XmlItemDetalhe, pedidoItemId: string | null) => void;
}

interface XmlDeParaRowRightProps {
  item: XmlItemDetalhe;
  ignorado: boolean;
  readOnly: boolean;
  isSaving: boolean;
  pedidoItens: XmlPedidoItemDetalhe[];
  actions: XmlDeParaRowActions;
}

export function XmlDeParaRowRight({
  item,
  ignorado,
  readOnly,
  isSaving,
  pedidoItens,
  actions,
}: XmlDeParaRowRightProps) {
  const [fatorText, setFatorText] = useState(String(item.fatorConversao));

  useEffect(() => {
    setFatorText(String(item.fatorConversao));
  }, [item.fatorConversao]);

  const commitFator = () => {
    const parsed = Number(fatorText.replace(',', '.'));
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setFatorText(String(item.fatorConversao));
      return;
    }
    if (parsed !== item.fatorConversao) {
      actions.onChangeFator(item, parsed);
    }
  };

  if (ignorado || (readOnly && !item.produto)) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-100/80 px-3 py-2 text-xs text-slate-600 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-400">
        <span className="inline-flex items-center gap-1.5 font-semibold">
          <Ban className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Item ignorado (consumo/brinde — não atualiza catálogo)</span>
        </span>
        {!readOnly && (
          <button
            type="button"
            onClick={() => actions.onToggleIgnorar(item.id)}
            className="inline-flex min-h-7 items-center gap-1 rounded-md border border-slate-300 bg-white px-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            <span>Restaurar</span>
          </button>
        )}
      </div>
    );
  }

  if (item.produto) {
    const parsedFator = Number(fatorText.replace(',', '.'));
    const fatorEfetivo =
      Number.isFinite(parsedFator) && parsedFator > 0 ? parsedFator : item.fatorConversao;
    const qtdConvertida = Number((item.qCom * fatorEfetivo).toFixed(4));
    const pedidoItemAtual = pedidoItens.find((p) => p.id === item.pedidoItemId) ?? null;

    return (
      <div className="space-y-2 rounded-lg border border-emerald-200 bg-emerald-50/60 p-2.5 dark:border-emerald-800/70 dark:bg-emerald-950/30">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 space-y-0.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-900 dark:bg-emerald-900/70 dark:text-emerald-200">
                <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                <span>Vinculado</span>
              </span>
              {item.produto.codigoErp && (
                <span className="rounded bg-white/90 px-1.5 py-0.5 font-mono text-[11px] font-bold text-slate-800 tabular-nums dark:bg-slate-900 dark:text-slate-200">
                  ERP {item.produto.codigoErp}
                </span>
              )}
              {item.produto.marca && (
                <span className="text-[11px] font-bold uppercase text-amber-700 dark:text-amber-400">
                  {item.produto.marca}
                </span>
              )}
            </div>
            <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              {item.produto.descricao}
            </p>
          </div>

          {!readOnly && (
            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                disabled={isSaving}
                onClick={() => actions.onAbrirSelecionar(item)}
                title="Trocar produto"
                className="inline-flex h-7 items-center gap-1 rounded-md border border-slate-200 bg-white px-2 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <Search className="h-3 w-3" aria-hidden="true" />
                <span>Trocar</span>
              </button>
              <button
                type="button"
                disabled={isSaving}
                onClick={() => actions.onRemoverVinculo(item)}
                aria-label="Remover vínculo"
                title="Remover vínculo"
                className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-500 hover:border-red-300 hover:bg-red-50 hover:text-red-700 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400 dark:hover:border-red-800 dark:hover:bg-red-950/60 dark:hover:text-red-300"
              >
                <Unlink className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-0.5 text-xs">
          <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-300">
            <span>Fator Emb.:</span>
            {readOnly ? (
              <span className="font-mono font-bold tabular-nums">
                {formatDecimalBr(item.fatorConversao, 4)}
              </span>
            ) : (
              <input
                type="text"
                inputMode="decimal"
                value={fatorText}
                disabled={isSaving}
                onChange={(e) => setFatorText(e.target.value)}
                onBlur={commitFator}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    commitFator();
                  }
                }}
                aria-label={`Fator de conversão do item ${item.numeroItemXml}`}
                className="h-7 w-16 rounded-md border border-slate-300 bg-white px-2 text-right font-mono text-xs font-semibold text-slate-900 tabular-nums dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            )}
          </label>

          {fatorEfetivo !== 1 && (
            <span className="rounded-md bg-emerald-100/90 px-2 py-0.5 font-mono text-[11px] font-bold text-emerald-900 tabular-nums dark:bg-emerald-900/60 dark:text-emerald-200">
              → {formatDecimalBr(qtdConvertida, 4)} {item.produto.unidade}
            </span>
          )}

          {pedidoItens.length > 0 && (
            <div className="flex min-w-[200px] flex-1 items-center gap-1.5">
              <span className="shrink-0 text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                Pedido:
              </span>
              {readOnly ? (
                <span className="truncate text-[11px] font-semibold text-slate-800 dark:text-slate-200">
                  {pedidoItemAtual ? pedidoItemAtual.descricaoSnapshot : 'Sem item do pedido'}
                </span>
              ) : (
                <select
                  value={item.pedidoItemId ?? ''}
                  disabled={isSaving}
                  onChange={(e) => actions.onChangePedidoItem(item, e.target.value || null)}
                  aria-label={`Item do pedido para item ${item.numeroItemXml}`}
                  className="h-7 min-w-0 flex-1 rounded-md border border-slate-300 bg-white px-2 text-[11px] font-medium text-slate-900 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                >
                  <option value="">Não baixar em item do pedido</option>
                  {pedidoItens.map((pi) => (
                    <option key={pi.id} value={pi.id}>
                      {pi.descricaoSnapshot} (Ped: {formatDecimalBr(pi.quantidadePedida, 2)} ·
                      Saldo: {formatDecimalBr(pi.saldoFaltante, 2)})
                    </option>
                  ))}
                </select>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  if (item.sugestaoProduto) {
    const sug = item.sugestaoProduto;
    return (
      <div className="space-y-2 rounded-lg border border-amber-300 bg-amber-50/70 p-2.5 dark:border-amber-800/70 dark:bg-amber-950/30">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-200/90 px-2 py-0.5 text-[10px] font-bold text-amber-950 dark:bg-amber-900/70 dark:text-amber-200">
            <Sparkles className="h-3 w-3" aria-hidden="true" />
            <span>
              Sugestão {sug.origemSugestao === 'EAN' ? 'EAN' : 'Código'}
            </span>
          </span>
          {sug.produto.codigoErp && (
            <span className="rounded bg-white px-1.5 py-0.5 font-mono text-[11px] font-bold text-slate-800 tabular-nums dark:bg-slate-900 dark:text-slate-200">
              ERP {sug.produto.codigoErp}
            </span>
          )}
          {sug.produto.marca && (
            <span className="text-[11px] font-bold uppercase text-amber-800 dark:text-amber-300">
              {sug.produto.marca}
            </span>
          )}
        </div>

        <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
          {sug.produto.descricao}
        </p>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            disabled={isSaving}
            onClick={() => actions.onAceitarSugestao(item)}
            className="inline-flex min-h-8 items-center gap-1 rounded-md bg-amber-500 px-2.5 text-xs font-bold text-slate-950 transition hover:bg-amber-400 disabled:opacity-50"
          >
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Aceitar Sugestão</span>
          </button>
          <button
            type="button"
            disabled={isSaving}
            onClick={() => actions.onAbrirSelecionar(item)}
            className="inline-flex min-h-8 items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Search className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Outro</span>
          </button>
          <button
            type="button"
            disabled={isSaving}
            onClick={() => actions.onAbrirCadastrar(item)}
            className="inline-flex min-h-8 items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Cadastrar</span>
          </button>
          <button
            type="button"
            onClick={() => actions.onToggleIgnorar(item.id)}
            className="ml-auto inline-flex min-h-8 items-center gap-1 rounded-md px-2 text-[11px] font-semibold text-slate-500 hover:bg-slate-200/70 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <Ban className="h-3 w-3" aria-hidden="true" />
            <span>Ignorar</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-lg border border-dashed border-slate-300 bg-white p-2.5 dark:border-slate-700 dark:bg-slate-900/60">
      <button
        type="button"
        disabled={isSaving}
        onClick={() => actions.onAbrirSelecionar(item)}
        className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-slate-900 px-3 text-xs font-bold text-white transition hover:bg-slate-800 disabled:opacity-50 dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400"
      >
        <Search className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Selecionar Produto</span>
      </button>
      <button
        type="button"
        disabled={isSaving}
        onClick={() => actions.onAbrirCadastrar(item)}
        className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-800 transition hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
      >
        <Plus className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" aria-hidden="true" />
        <span>Cadastrar Rápido</span>
      </button>
      <button
        type="button"
        onClick={() => actions.onToggleIgnorar(item.id)}
        className="ml-auto inline-flex min-h-8 items-center gap-1 rounded-md px-2 text-[11px] font-semibold text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
      >
        <Ban className="h-3 w-3" aria-hidden="true" />
        <span>Ignorar</span>
      </button>
    </div>
  );
}
