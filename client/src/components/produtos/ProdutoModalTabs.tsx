import { useRef, type KeyboardEvent } from 'react';
import { Lock } from 'lucide-react';

export type ProdutoTabKey = 'dados' | 'fornecedores';

interface ProdutoModalTabsProps {
  activeTab: ProdutoTabKey;
  isEditing: boolean;
  tabDadosId: string;
  tabFornecedoresId: string;
  fornecedoresCount: number;
  onSelectTab: (tab: ProdutoTabKey) => void;
}

export function ProdutoModalTabs({
  activeTab,
  isEditing,
  tabDadosId,
  tabFornecedoresId,
  fornecedoresCount,
  onSelectTab,
}: ProdutoModalTabsProps) {
  const tabDadosRef = useRef<HTMLButtonElement>(null);
  const tabFornecedoresRef = useRef<HTMLButtonElement>(null);

  const handleTabKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!isEditing) return;
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      const next: ProdutoTabKey = activeTab === 'dados' ? 'fornecedores' : 'dados';
      onSelectTab(next);
      if (next === 'dados') tabDadosRef.current?.focus();
      else tabFornecedoresRef.current?.focus();
    }
  };

  return (
    <div
      role="tablist"
      aria-label="Seções do produto"
      onKeyDown={handleTabKeyDown}
      className="mb-5 flex gap-1 overflow-x-auto border-b border-slate-200 dark:border-slate-800"
    >
      <button
        ref={tabDadosRef}
        id={tabDadosId}
        type="button"
        role="tab"
        aria-selected={activeTab === 'dados'}
        tabIndex={activeTab === 'dados' ? 0 : -1}
        onClick={() => onSelectTab('dados')}
        className={`AppTabs-tab shrink-0 px-4 py-2.5 text-sm font-semibold transition ${
          activeTab === 'dados'
            ? 'text-amber-700 dark:text-amber-400'
            : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
        }`}
      >
        Dados Gerais
      </button>

      <button
        ref={tabFornecedoresRef}
        id={tabFornecedoresId}
        type="button"
        role="tab"
        disabled={!isEditing}
        aria-selected={activeTab === 'fornecedores'}
        tabIndex={activeTab === 'fornecedores' ? 0 : -1}
        onClick={() => {
          if (isEditing) onSelectTab('fornecedores');
        }}
        className={`AppTabs-tab inline-flex shrink-0 items-center gap-2 px-4 py-2.5 text-sm font-semibold transition ${
          !isEditing
            ? 'cursor-not-allowed text-slate-400 dark:text-slate-600'
            : activeTab === 'fornecedores'
              ? 'text-amber-700 dark:text-amber-400'
              : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
        }`}
      >
        <span>Códigos por Fornecedor</span>
        {isEditing ? (
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-700 tabular-nums dark:bg-slate-800 dark:text-slate-300">
            {fornecedoresCount}
          </span>
        ) : (
          <Lock className="h-3.5 w-3.5" aria-hidden="true" />
        )}
      </button>
    </div>
  );
}
