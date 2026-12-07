import type { RefObject } from 'react';
import { Plus } from 'lucide-react';

interface ListaAvulsoFormProps {
  descricaoLivreInputRef: RefObject<HTMLInputElement | null>;
  descricaoLivre: string;
  onDescricaoLivreChange: (value: string) => void;
  codigoLivre: string;
  onCodigoLivreChange: (value: string) => void;
  marcaLivre: string;
  onMarcaLivreChange: (value: string) => void;
  aplicacaoLivre: string;
  onAplicacaoLivreChange: (value: string) => void;
  quantidade: string;
  onQuantidadeChange: (value: string) => void;
  urgente: boolean;
  onUrgenteChange: (value: boolean) => void;
  observacao: string;
  onObservacaoChange: (value: string) => void;
  cadastrarProduto: boolean;
  onCadastrarProdutoChange: (value: boolean) => void;
  isSubmitting: boolean;
  disabled: boolean;
}

export function ListaAvulsoForm({
  descricaoLivreInputRef,
  descricaoLivre,
  onDescricaoLivreChange,
  codigoLivre,
  onCodigoLivreChange,
  marcaLivre,
  onMarcaLivreChange,
  aplicacaoLivre,
  onAplicacaoLivreChange,
  quantidade,
  onQuantidadeChange,
  urgente,
  onUrgenteChange,
  observacao,
  onObservacaoChange,
  cadastrarProduto,
  onCadastrarProdutoChange,
  isSubmitting,
  disabled,
}: ListaAvulsoFormProps) {
  return (
    <div className="space-y-3">
      <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        <div className="sm:col-span-2">
          <label
            htmlFor="avulso-descricao"
            className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
          >
            Descrição da Peça *
          </label>
          <input
            ref={descricaoLivreInputRef}
            id="avulso-descricao"
            type="text"
            value={descricaoLivre}
            onChange={(e) => onDescricaoLivreChange(e.target.value)}
            placeholder="Ex.: Kit Embreagem, Sonda Lambda..."
            className="min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
          />
        </div>

        <div>
          <label
            htmlFor="avulso-codigo"
            className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
          >
            Código / Referência
          </label>
          <input
            id="avulso-codigo"
            type="text"
            value={codigoLivre}
            onChange={(e) => onCodigoLivreChange(e.target.value)}
            placeholder="Ex.: VKBC-20015"
            className="min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 font-mono text-sm text-slate-900 placeholder:text-slate-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
          />
        </div>

        <div>
          <label
            htmlFor="avulso-marca"
            className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
          >
            Marca
          </label>
          <input
            id="avulso-marca"
            type="text"
            value={marcaLivre}
            onChange={(e) => onMarcaLivreChange(e.target.value)}
            placeholder="Ex.: LUK, BOSCH..."
            className="min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
          />
        </div>
      </div>

      <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-12 lg:items-end">
        <div className="lg:col-span-4">
          <label
            htmlFor="avulso-aplicacao"
            className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
          >
            Aplicação / Veículo
          </label>
          <input
            id="avulso-aplicacao"
            type="text"
            value={aplicacaoLivre}
            onChange={(e) => onAplicacaoLivreChange(e.target.value)}
            placeholder="Ex.: Gol G5 1.6 2010"
            className="min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
          />
        </div>

        <div className="lg:col-span-2">
          <label
            htmlFor="avulso-qtd"
            className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
          >
            Qtd. (opcional)
          </label>
          <input
            id="avulso-qtd"
            type="number"
            step="any"
            min="0.0001"
            value={quantidade}
            onChange={(e) => onQuantidadeChange(e.target.value)}
            placeholder="A definir"
            className="min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-900 tabular-nums placeholder:font-normal placeholder:text-slate-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>

        <div className="lg:col-span-2">
          <label className="inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-2.5 text-xs font-bold text-slate-800 select-none has-[:checked]:border-red-300 has-[:checked]:bg-red-50 has-[:checked]:text-red-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:has-[:checked]:border-red-800 dark:has-[:checked]:bg-red-950/60 dark:has-[:checked]:text-red-300">
            <input
              type="checkbox"
              checked={urgente}
              onChange={(e) => onUrgenteChange(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 accent-red-600"
            />
            <span>Urgente</span>
          </label>
        </div>

        <div className="lg:col-span-2">
          <label
            htmlFor="avulso-obs"
            className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
          >
            Observação
          </label>
          <input
            id="avulso-obs"
            type="text"
            value={observacao}
            onChange={(e) => onObservacaoChange(e.target.value)}
            placeholder="Cliente / prazo"
            className="min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
          />
        </div>

        <div className="lg:col-span-2">
          <button
            type="submit"
            disabled={isSubmitting || disabled}
            className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-lg bg-brand-600 px-3 text-sm font-semibold text-brand-fg shadow-xs transition hover:bg-brand-700 disabled:opacity-50 dark:hover:bg-brand-500"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>{isSubmitting ? 'Salvando...' : 'Adicionar à Lista'}</span>
          </button>
        </div>
      </div>

      <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 select-none dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-300">
        <input
          type="checkbox"
          checked={cadastrarProduto}
          onChange={(e) => onCadastrarProdutoChange(e.target.checked)}
          className="h-4 w-4 rounded border-slate-300 accent-brand-600"
        />
        <span>Já salvar também no cadastro de produtos (sem código ERP)</span>
      </label>
    </div>
  );
}
