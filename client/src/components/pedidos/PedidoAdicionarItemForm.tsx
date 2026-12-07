import { useState, type FormEvent } from 'react';
import { Plus } from 'lucide-react';
import { ProdutoAutocomplete } from '@/components/ProdutoAutocomplete';
import type { Produto } from '@/types/produtos';

interface PedidoAdicionarItemFormProps {
  isSubmitting: boolean;
  onError: (message: string) => void;
  onSubmitItem: (payload: {
    produtoId: string | null;
    descricao: string | null;
    codigo: string | null;
    marca: string | null;
    quantidadePedida: number;
    valorUnitario: number | null;
  }) => void;
}

export function PedidoAdicionarItemForm({
  isSubmitting,
  onError,
  onSubmitItem,
}: PedidoAdicionarItemFormProps) {
  const [addProduto, setAddProduto] = useState<Produto | null>(null);
  const [addDescricao, setAddDescricao] = useState('');
  const [addCodigo, setAddCodigo] = useState('');
  const [addMarca, setAddMarca] = useState('');
  const [addQtd, setAddQtd] = useState('1');
  const [addValor, setAddValor] = useState('');

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();

    const qtdNum = Number(addQtd.replace(',', '.'));
    if (!Number.isFinite(qtdNum) || qtdNum <= 0) {
      onError('Informe uma quantidade maior que zero.');
      return;
    }

    if (!addProduto && !addDescricao.trim() && !addCodigo.trim()) {
      onError('Selecione uma peça do catálogo ou informe descrição/código.');
      return;
    }

    let valorNum: number | null = null;
    if (addValor.trim()) {
      const parsed = Number(addValor.replace(',', '.'));
      if (!Number.isFinite(parsed) || parsed < 0) {
        onError('Valor unitário inválido.');
        return;
      }
      valorNum = parsed;
    }

    onSubmitItem({
      produtoId: addProduto?.id ?? null,
      descricao: addProduto ? null : addDescricao.trim() || null,
      codigo: addProduto ? null : addCodigo.trim() || null,
      marca: addProduto ? null : addMarca.trim() || null,
      quantidadePedida: qtdNum,
      valorUnitario: valorNum,
    });
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-3 border-b border-slate-200 bg-brand-50/40 p-4 dark:border-slate-800 dark:bg-brand-500/10 print:hidden"
    >
      <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
        Adicionar item extra neste pedido em aberto
      </p>
      <ProdutoAutocomplete
        value={addProduto}
        onSelect={setAddProduto}
        placeholder="Buscar peça do catálogo (opcional)..."
      />
      {!addProduto && (
        <div className="grid gap-2 sm:grid-cols-3">
          <input
            type="text"
            value={addCodigo}
            onChange={(e) => setAddCodigo(e.target.value)}
            placeholder="Código / Ref."
            aria-label="Código da peça"
            className="min-h-9 rounded-lg border border-slate-300 bg-white px-3 font-mono text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
          <input
            type="text"
            value={addMarca}
            onChange={(e) => setAddMarca(e.target.value)}
            placeholder="Marca"
            aria-label="Marca da peça"
            className="min-h-9 rounded-lg border border-slate-300 bg-white px-3 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
          <input
            type="text"
            value={addDescricao}
            onChange={(e) => setAddDescricao(e.target.value)}
            placeholder="Descrição *"
            aria-label="Descrição da peça"
            className="min-h-9 rounded-lg border border-slate-300 bg-white px-3 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>
      )}
      <div className="flex flex-wrap items-end gap-2">
        <div className="w-28">
          <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
            Qtd. pedida
          </label>
          <input
            type="number"
            step="any"
            min="0.0001"
            value={addQtd}
            onChange={(e) => setAddQtd(e.target.value)}
            className="min-h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-semibold text-slate-900 tabular-nums dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>
        <div className="w-36">
          <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
            Valor unit. (R$)
          </label>
          <input
            type="number"
            step="0.01"
            min="0"
            value={addValor}
            onChange={(e) => setAddValor(e.target.value)}
            placeholder="Opcional"
            className="min-h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs text-slate-900 tabular-nums dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>
        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex min-h-9 items-center gap-1 rounded-lg bg-brand-600 px-3.5 text-xs font-semibold text-brand-fg hover:bg-brand-700 disabled:opacity-50 dark:hover:bg-brand-500"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{isSubmitting ? 'Incluindo...' : 'Incluir'}</span>
        </button>
      </div>
    </form>
  );
}
