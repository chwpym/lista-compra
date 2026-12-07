import { useRef, type KeyboardEvent } from 'react';
import { Lock } from 'lucide-react';

export type ProdutoTabKey = 'dados' | 'fornecedores' | 'historico';

const TAB_ORDER: ProdutoTabKey[] = ['dados', 'fornecedores', 'historico'];

interface ProdutoModalTabsProps {
  activeTab: ProdutoTabKey;
  isEditing: boolean;
  tabDadosId: string;
  tabFornecedoresId: string;
  tabHistoricoId: string;
  fornecedoresCount: number;
  onSelectTab: (tab: ProdutoTabKey) => void;
}

export function ProdutoModalTabs({
  activeTab,
  isEditing,
  tabDadosId,
  tabFornecedoresId,
  tabHistoricoId,
  fornecedoresCount,
  onSelectTab,
}: ProdutoModalTabsProps) {
  const tabDadosRef = useRef<HTMLButtonElement>(null);
  const tabFornecedoresRef = useRef<HTMLButtonElement>(null);
  const tabHistoricoRef = useRef<HTMLButtonElement>(null);

  const focusTab = (tab: ProdutoTabKey) => {
    if (tab === 'dados') tabDadosRef.current?.focus();
    else if (tab === 'fornecedores') tabFornecedoresRef.current?.focus();
    else tabHistoricoRef.current?.focus();
  };

  const handleTabKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!isEditing) return;
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      const idx = TAB_ORDER.indexOf(activeTab);
      const delta = event.key === 'ArrowRight' ? 1 : -1;
      const next = TAB_ORDER[(idx + delta + TAB_ORDER.length) % TAB_ORDER.length];
      onSelectTab(next);
      focusTab(next);
    }
  };

  const tabClass = (tab: ProdutoTabKey, locked = false) =>
    `AppTabs-tab inline-flex shrink-0 items-center gap-2 px-4 py-2.5 text-sm font-semibold transition ${
      locked
        ? 'cursor-not-allowed text-slate-400 dark:text-slate-600'
        : activeTab === tab
          ? 'text-amber-700 dark:text-amber-400'
          : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
    }`;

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
        className={tabClass('dados')}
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
        className={tabClass('fornecedores', !isEditing)}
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

      <button
        ref={tabHistoricoRef}
        id={tabHistoricoId}
        type="button"
        role="tab"
        disabled={!isEditing}
        aria-selected={activeTab === 'historico'}
        tabIndex={activeTab === 'historico' ? 0 : -1}
        onClick={() => {
          if (isEditing) onSelectTab('historico');
        }}
        className={tabClass('historico', !isEditing)}
      >
        <span>Histórico de Preços</span>
        {!isEditing && <Lock className="h-3.5 w-3.5" aria-hidden="true" />}
      </button>
    </div>
  );
}
