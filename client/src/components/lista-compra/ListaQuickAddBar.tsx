import type { FormEvent, RefObject } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  PackagePlus,
  Plus,
  Search,
  Sparkles,
} from 'lucide-react';
import { ListaAvulsoForm } from '@/components/lista-compra/ListaAvulsoForm';

interface ListaQuickAddBarProps {
  descricaoLivreInputRef: RefObject<HTMLInputElement | null>;
  modoAvulso: boolean;
  onToggleModoAvulso: () => void;
  onOpenBuscarCatalogo: () => void;
  onOpenNovoProduto: () => void;
  onOpenReposicao: () => void;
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
  descricaoLivreInputRef,
  modoAvulso,
  onToggleModoAvulso,
  onOpenBuscarCatalogo,
  onOpenNovoProduto,
  onOpenReposicao,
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
  return (
    <section
      aria-label="Ações de inclusão na lista de compras"
      className="rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            Incluir Peças na Lista
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Busque e marque várias peças do catálogo de uma vez ou lance um item avulso.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={disabled}
            onClick={onOpenBuscarCatalogo}
            className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg bg-brand-600 px-3.5 text-sm font-semibold text-brand-fg shadow-xs transition hover:bg-brand-700 disabled:opacity-50 dark:hover:bg-brand-500"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
            <span>+ Buscar no Catálogo</span>
          </button>

          <button
            type="button"
            disabled={disabled}
            onClick={onToggleModoAvulso}
            aria-expanded={modoAvulso}
            className={`inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition disabled:opacity-50 ${
              modoAvulso
                ? 'border-orange-300 bg-orange-100 text-orange-900 dark:border-orange-800 dark:bg-orange-950/60 dark:text-orange-300'
                : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <PackagePlus className="h-4 w-4" aria-hidden="true" />
            <span>{modoAvulso ? 'Fechar Item Avulso' : '+ Item Avulso'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenNovoProduto}
            className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <Plus className="h-3.5 w-3.5 text-brand-600 dark:text-brand-400" aria-hidden="true" />
            <span>+ Novo Produto</span>
          </button>

          <button
            type="button"
            disabled={disabled}
            onClick={onOpenReposicao}
            className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 text-xs font-semibold text-amber-900 transition hover:bg-amber-100 disabled:opacity-50 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-300 dark:hover:bg-amber-950/80"
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reposição</span>
          </button>
        </div>
      </div>

      {modoAvulso && (
        <form
          onSubmit={onSubmit}
          className="space-y-3 border-t border-slate-100 p-4 dark:border-slate-800"
        >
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
        </form>
      )}

      {(entryError || entryFeedback) && (
        <div className="space-y-2 border-t border-slate-100 px-4 py-3 dark:border-slate-800">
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
        </div>
      )}
    </section>
  );
}
