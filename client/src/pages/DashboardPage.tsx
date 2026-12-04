import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, RefreshCw } from 'lucide-react';
import { PessoaModal } from '@/components/PessoaModal';
import { ProdutoModal } from '@/components/ProdutoModal';
import { DashboardKpiGrid } from '@/components/dashboard/DashboardKpiGrid';
import { DashboardListaPanel } from '@/components/dashboard/DashboardListaPanel';
import { DashboardPedidosPanel } from '@/components/dashboard/DashboardPedidosPanel';
import { DashboardQuickActions } from '@/components/dashboard/DashboardQuickActions';
import { SelecionarProdutosModal } from '@/components/lista-compra/SelecionarProdutosModal';
import { SugestoesReposicaoModal } from '@/components/produtos/SugestoesReposicaoModal';
import { useAuth } from '@/contexts/AuthContext';
import { useEmpresa } from '@/contexts/EmpresaContext';
import { ApiError, apiFetch } from '@/lib/api';
import type { DashboardResponse } from '@/types/dashboard';

export function DashboardPage() {
  const { user } = useAuth();
  const { empresaAtiva } = useEmpresa();
  const queryClient = useQueryClient();
  const empresaId = empresaAtiva?.id ?? '';

  const [buscarCatalogoOpen, setBuscarCatalogoOpen] = useState(false);
  const [novoProdutoOpen, setNovoProdutoOpen] = useState(false);
  const [novoFornecedorOpen, setNovoFornecedorOpen] = useState(false);
  const [reposicaoOpen, setReposicaoOpen] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const dashboardQuery = useQuery({
    queryKey: ['dashboard', empresaId],
    queryFn: () =>
      apiFetch<DashboardResponse>(
        `/api/dashboard?empresaId=${encodeURIComponent(empresaId)}`,
      ),
    enabled: Boolean(empresaId),
    staleTime: 15_000,
  });

  const data = dashboardQuery.data;

  return (
    <div className="space-y-5">
      <DashboardQuickActions
        userName={user?.nome ?? 'Usuário'}
        empresaNome={empresaAtiva ? `${empresaAtiva.codigoErp} — ${empresaAtiva.razaoSocial}` : null}
        empresaId={empresaId}
        onOpenBuscarCatalogo={() => {
          setFeedback(null);
          setBuscarCatalogoOpen(true);
        }}
        onOpenNovoProduto={() => {
          setFeedback(null);
          setNovoProdutoOpen(true);
        }}
        onOpenNovoFornecedor={() => {
          setFeedback(null);
          setNovoFornecedorOpen(true);
        }}
      />

      {feedback && (
        <div
          role="status"
          className="flex items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800 dark:border-emerald-900/70 dark:bg-emerald-950/50 dark:text-emerald-300"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{feedback}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs font-semibold underline underline-offset-2 hover:opacity-80"
          >
            Fechar
          </button>
        </div>
      )}

      {dashboardQuery.isError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:border-red-900/70 dark:bg-red-950/60 dark:text-red-300"
        >
          <span>
            {dashboardQuery.error instanceof ApiError
              ? dashboardQuery.error.message
              : 'Não foi possível carregar os indicadores do dashboard.'}
          </span>
          <button
            type="button"
            onClick={() => void dashboardQuery.refetch()}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-red-300 bg-white px-3 text-xs font-semibold text-red-700 transition hover:bg-red-100 dark:border-red-800 dark:bg-red-950 dark:text-red-200 dark:hover:bg-red-900/60"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Tentar novamente</span>
          </button>
        </div>
      )}

      <DashboardKpiGrid
        kpis={data?.kpis}
        isLoading={dashboardQuery.isLoading}
        onOpenReposicao={() => setReposicaoOpen(true)}
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <DashboardListaPanel
          items={data?.itensRecentesLista ?? []}
          isLoading={dashboardQuery.isLoading}
          onOpenBuscarCatalogo={() => setBuscarCatalogoOpen(true)}
        />

        <DashboardPedidosPanel
          pedidos={data?.pedidosEmAndamento ?? []}
          isLoading={dashboardQuery.isLoading}
        />
      </div>

      <SelecionarProdutosModal
        isOpen={buscarCatalogoOpen}
        empresaId={empresaId}
        onClose={() => setBuscarCatalogoOpen(false)}
        onAdded={(total) => {
          setFeedback(`${total} item(ns) adicionado(s) à lista a comprar.`);
        }}
      />

      <ProdutoModal
        isOpen={novoProdutoOpen}
        produtoId={null}
        autoCloseOnCreate
        onClose={() => setNovoProdutoOpen(false)}
        onCreated={(created) => {
          setFeedback(`Produto "${created.descricao}" cadastrado no catálogo.`);
        }}
      />

      <PessoaModal
        isOpen={novoFornecedorOpen}
        pessoa={null}
        onClose={() => setNovoFornecedorOpen(false)}
        onSaved={(saved) => {
          void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
          setFeedback(`Cadastro "${saved.razaoSocial}" salvo com sucesso.`);
        }}
      />

      <SugestoesReposicaoModal
        isOpen={reposicaoOpen}
        empresaId={empresaId}
        onClose={() => setReposicaoOpen(false)}
      />
    </div>
  );
}
