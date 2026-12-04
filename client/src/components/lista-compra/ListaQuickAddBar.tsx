import { useState, type FormEvent, type RefObject } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  PackagePlus,
  Plus,
} from 'lucide-react';
import { ProdutoAutocomplete } from '@/components/ProdutoAutocomplete';
import { ListaAvulsoForm } from '@/components/lista-compra/ListaAvulsoForm';
import type { Produto } from '@/types/produtos';

interface ListaQuickAddBarProps {
  produtoInputRef: RefObject<HTMLInputElement | null>;
  descricaoLivreInputRef: RefObject<HTMLInputElement | null>;
  modoAvulso: boolean;
  onToggleModoAvulso: () => void;
  selectedProduto: Produto | null;
  onSelectProduto: (produto: Produto | null) => void;
  codigoLivre: string;
  onCodigoLivreChange: (v: string) => void;
  marcaLivre: string;
  onMarcaLivreChange: (v: string) => void;
  descricaoLivre: string;
  onDescricaoLivreChange: (v: string) => void;
  aplicacaoLivre: string;
  onAplicacaoLivreChange: (v: string) => void;
  cadastrarProduto: boolean;
  onCadastrarProdutoChange: (v: boolean) => void;
  quantidade: string;
  onQuantidadeChange: (v: string) => void;
  urgente: boolean;
  onUrgenteChange: (v: boolean) => void;
  observacao: string;
  onObservacaoChange: (v: string) => void;
  isSubmitting: boolean;
  disabled: boolean;
  entryError: string | null;
  entryFeedback: string | null;
  onSubmit: (event: FormEvent) => void;
}

export function ListaQuickAddBar({
  produtoInputRef,
  descricaoLivreInputRef,
  modoAvulso,
  onToggleModoAvulso,
  selectedProduto,
  onSelectProduto,
  codigoLivre,
  onCodigoLivreChange,
  marcaLivre,
  onMarcaLivreChange,
  descricaoLivre,
  onDescricaoLivreChange,
  aplicacaoLivre,
  onAplicacaoLivreChange,
  cadastrarProduto,
  onCadastrarProdutoChange,
  quantidade,
  onQuantidadeChange,
  urgente,
  onUrgenteChange,
  observacao,
  onObservacaoChange,
  isSubmitting,
  disabled,
  entryError,
  entryFeedback,
  onSubmit,
}: ListaQuickAddBarProps) {
  const [mobileEntryExpanded, setMobileEntryExpanded] = useState(true);

  return (
    <section
      aria-label="Lançamento rápido na lista de compras"
      className="rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 dark:border-slate-800">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            Lançamento Rápido
          </h3>
          <button
            type="button"
            onClick={onToggleModoAvulso}
            aria-pressed={modoAvulso}
            className={`inline-flex min-h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition ${
              modoAvulso
                ? 'border-orange-300 bg-orange-100 text-orange-900 dark:border-orange-800 dark:bg-orange-950/60 dark:text-orange-300'
                : 'border-slate-300 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <PackagePlus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {modoAvulso
                ? 'Voltar para busca no catálogo'
                : 'Lançar item avulso (sem cadastro)'}
            </span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => setMobileEntryExpanded((prev) => !prev)}
          aria-expanded={mobileEntryExpanded}
          className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 md:hidden"
        >
          <span>{mobileEntryExpanded ? 'Recolher' : 'Expandir'}</span>
          {mobileEntryExpanded ? (
            <ChevronUp className="h-4 w-4" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-4 w-4" aria-hidden="true" />
          )}
        </button>
      </div>

      <form
        onSubmit={onSubmit}
        className={`${mobileEntryExpanded ? 'block' : 'hidden md:block'} space-y-3 p-4`}
      >
        {!modoAvulso ? (
          <div className="grid gap-2.5 md:grid-cols-12 md:items-end">
            <div className="md:col-span-5">
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Peça do Catálogo *
              </label>
              <ProdutoAutocomplete
                value={selectedProduto}
                onSelect={onSelectProduto}
                inputRef={produtoInputRef}
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5 md:col-span-3 md:grid-cols-2">
              <div>
                <label
                  htmlFor="quick-qtd"
                  className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Qtd. *
                </label>
                <input
                  id="quick-qtd"
                  type="number"
                  step="any"
                  min="0.0001"
                  value={quantidade}
                  onChange={(e) => onQuantidadeChange(e.target.value)}
                  className="min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-900 tabular-nums dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>

              <div className="flex items-end">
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
            </div>

            <div className="md:col-span-2">
              <label
                htmlFor="quick-obs"
                className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Observação
              </label>
              <input
                id="quick-obs"
                type="text"
                value={observacao}
                onChange={(e) => onObservacaoChange(e.target.value)}
                placeholder="Ex.: Encomenda..."
                className="min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
              />
            </div>

            <div className="md:col-span-2">
              <button
                type="submit"
                disabled={isSubmitting || disabled}
                className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-lg bg-amber-500 px-3 text-sm font-bold text-slate-950 shadow-xs transition hover:bg-amber-400 disabled:opacity-50"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>{isSubmitting ? 'Adicionando...' : 'Adicionar à Lista'}</span>
              </button>
            </div>
          </div>
        ) : (
          <ListaAvulsoForm
            descricaoLivreInputRef={descricaoLivreInputRef}
            descricaoLivre={descricaoLivre}
            onDescricaoLivreChange={onDescricaoLivreChange}
            codigoLivre={codigoLivre}
            onCodigoLivreChange={onCodigoLivreChange}
            marcaLivre={marcaLivre}
            onMarcaLivreChange={onMarcaLivreChange}
            aplicacaoLivre={aplicacaoLivre}
            onAplicacaoLivreChange={onAplicacaoLivreChange}
            quantidade={quantidade}
            onQuantidadeChange={onQuantidadeChange}
            urgente={urgente}
            onUrgenteChange={onUrgenteChange}
            observacao={observacao}
            onObservacaoChange={onObservacaoChange}
            cadastrarProduto={cadastrarProduto}
            onCadastrarProdutoChange={onCadastrarProdutoChange}
            isSubmitting={isSubmitting}
            disabled={disabled}
          />
        )}

        {entryError && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 dark:border-red-900/70 dark:bg-red-950/60 dark:text-red-300"
          >
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{entryError}</span>
          </div>
        )}

        {entryFeedback && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 dark:border-emerald-800/70 dark:bg-emerald-950/50 dark:text-emerald-300"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{entryFeedback}</span>
          </div>
        )}
      </form>
    </section>
  );
}
