import { useState } from 'react';
import { Building2, KeyRound, Users } from 'lucide-react';
import { EmpresasTab } from '@/components/configuracoes/EmpresasTab';
import { MinhaContaTab } from '@/components/configuracoes/MinhaContaTab';
import { UsuariosTab } from '@/components/configuracoes/UsuariosTab';
import { useAuth } from '@/contexts/AuthContext';

type ConfigTabId = 'conta' | 'usuarios' | 'empresas';

interface TabConfig {
  id: ConfigTabId;
  label: string;
  icon: typeof KeyRound;
  adminOnly?: boolean;
}

const TABS: TabConfig[] = [
  { id: 'conta', label: 'Minha Conta', icon: KeyRound },
  { id: 'usuarios', label: 'Usuários', icon: Users, adminOnly: true },
  { id: 'empresas', label: 'Empresas', icon: Building2, adminOnly: true },
];

export function ConfiguracoesPage() {
  const { user } = useAuth();
  const isAdmin = user?.perfil === 'ADMIN';
  const [activeTab, setActiveTab] = useState<ConfigTabId>('conta');

  const visibleTabs = TABS.filter((tab) => !tab.adminOnly || isAdmin);
  const currentTab: ConfigTabId =
    !isAdmin && activeTab !== 'conta' ? 'conta' : activeTab;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-1">
        <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          Configurações
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          {isAdmin
            ? 'Gerencie sua senha, operadores do sistema e empresas/filiais.'
            : 'Consulte seus dados de acesso e atualize sua senha.'}
        </p>
      </div>

      <div
        role="tablist"
        aria-label="Seções de configurações"
        className="flex flex-wrap gap-2 border-b border-slate-200 pb-3 dark:border-slate-800"
      >
        {visibleTabs.map((tab) => {
          const Icon = tab.icon;
          const selected = currentTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex min-h-10 items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-semibold transition ${
                selected
                  ? 'bg-brand-50 text-brand-700 ring-1 ring-brand-200 dark:bg-brand-500/15 dark:text-brand-300 dark:ring-brand-500/30'
                  : 'bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-100'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {currentTab === 'conta' && <MinhaContaTab />}
      {currentTab === 'usuarios' && isAdmin && <UsuariosTab />}
      {currentTab === 'empresas' && isAdmin && <EmpresasTab />}
    </div>
  );
}
