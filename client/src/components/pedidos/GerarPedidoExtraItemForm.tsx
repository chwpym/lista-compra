import { useState } from 'react';
import { Plus } from 'lucide-react';
import { ProdutoAutocomplete } from '@/components/ProdutoAutocomplete';
import type { Produto } from '@/types/produtos';

export interface DraftExtraRow {
  tempId: string;
  produto: Produto | null;
  descricao: string;
  marca: string;
  codigo: string;
  quantidadePedida: string;
  valorUnitario: string;
}

interface GerarPedidoExtraItemFormProps {
  onError: (message: string) => void;
  onAddExtra: (row: DraftExtraRow) => void;
}

export function GerarPedidoExtraItemForm({
  onError,
  onAddExtra,
}: GerarPedidoExtraItemFormProps) {
  const [extraProduto, setExtraProduto] = useState<Produto | null>(null);
  const [extraDescricao, setExtraDescricao] = useState('');
  const [extraMarca, setExtraMarca] = useState('');
  const [extraCodigo, setExtraCodigo] = useState('');
  const [extraQtd, setExtraQtd] = useState('1');
  const [extraValor, setExtraValor] = useState('');

  const handleAdd = () => {
    const qtd = Number(extraQtd.replace(',', '.'));
    if (!Number.isFinite(qtd) || qtd <= 0) {
      onError('Informe uma quantidade válida para o item extra.');
      return;
    }

    if (!extraProduto && !extraDescricao.trim() && !extraCodigo.trim()) {
      onError('Selecione um produto ou informe descrição/código do item extra.');
      return;
    }

    let valorNum: number | null = null;
    if (extraValor.trim()) {
      const parsed = Number(extraValor.replace(',', '.'));
      if (!Number.isFinite(parsed) || parsed < 0) {
        onError('Valor unitário do item extra é inválido.');
        return;
      }
      valorNum = parsed;
    }

    onAddExtra({
      tempId: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      produto: extraProduto,
      descricao: extraDescricao.trim(),
      marca: extraMarca.trim(),
      codigo: extraCodigo.trim(),
      quantidadePedida: String(qtd),
      valorUnitario: valorNum !== null ? String(valorNum) : '',
    });

    setExtraProduto(null);
    setExtraDescricao('');
    setExtraMarca('');
    setExtraCodigo('');
    setExtraQtd('1');
    setExtraValor('');
  };

  return (
    <div className="space-y-3 rounded-xl border border-dashed border-brand-300 bg-brand-50/40 p-3.5 dark:border-brand-500/40 dark:bg-brand-500/10">
      <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
        Incluir item direto neste pedido (sem passar pela lista)
      </p>

      <ProdutoAutocomplete
        value={extraProduto}
        onSelect={setExtraProduto}
        placeholder="Buscar peça no catálogo (opcional)..."
      />

      {!extraProduto && (
        <div className="grid gap-2 sm:grid-cols-3">
          <input
            type="text"
            value={extraCodigo}
            onChange={(e) => setExtraCodigo(e.target.value)}
            placeholder="Código / Ref."
            aria-label="Código do item extra"
            className="min-h-9 rounded-lg border border-slate-300 bg-white px-3 font-mono text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
          <input
            type="text"
            value={extraMarca}
            onChange={(e) => setExtraMarca(e.target.value)}
            placeholder="Marca"
            aria-label="Marca do item extra"
            className="min-h-9 rounded-lg border border-slate-300 bg-white px-3 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
          <input
            type="text"
            value={extraDescricao}
            onChange={(e) => setExtraDescricao(e.target.value)}
            placeholder="Descrição da peça *"
            aria-label="Descrição do item extra"
            className="min-h-9 rounded-lg border border-slate-300 bg-white px-3 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>
      )}

      <div className="flex flex-wrap items-end gap-2">
        <div className="w-28">
          <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
            Quantidade
          </label>
          <input
            type="number"
            step="any"
            min="0.0001"
            value={extraQtd}
            onChange={(e) => setExtraQtd(e.target.value)}
            className="min-h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-semibold text-slate-900 tabular-nums dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>
        <div className="w-36">
          <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
            Valor unit. (opcional)
          </label>
          <input
            type="number"
            step="0.01"
            min="0"
            value={extraValor}
            onChange={(e) => setExtraValor(e.target.value)}
            placeholder="0,00"
            className="min-h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs text-slate-900 tabular-nums dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>
        <button
          type="button"
          onClick={handleAdd}
          className="inline-flex min-h-9 items-center gap-1 rounded-lg bg-slate-900 px-3 text-xs font-semibold text-white transition hover:bg-slate-800 dark:bg-slate-700 dark:hover:bg-slate-600"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Incluir no pedido</span>
        </button>
      </div>
    </div>
  );
}
