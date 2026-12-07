import { useEffect, useId, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ModalDialog } from '@/components/ModalDialog';
import { ProdutoFornecedoresTab } from '@/components/ProdutoFornecedoresTab';
import { ProdutoDadosForm } from '@/components/produtos/ProdutoDadosForm';
import { ProdutoHistoricoPrecosTab } from '@/components/produtos/ProdutoHistoricoPrecosTab';
import {
  ProdutoModalTabs,
  type ProdutoTabKey,
} from '@/components/produtos/ProdutoModalTabs';
import { ApiError, apiFetch } from '@/lib/api';
import type { Produto, ProdutoDetalhe, ProdutoPayload } from '@/types/produtos';

interface ProdutoModalProps {
  isOpen: boolean;
  produtoId: string | null;
  onClose: () => void;
  onCreated?: (produto: Produto) => void;
  autoCloseOnCreate?: boolean;
  initialValues?: Partial<
    Pick<
      ProdutoPayload,
      'codigoErp' | 'codigoFabricante' | 'ean' | 'marca' | 'descricao' | 'unidade'
    >
  >;
}

export function ProdutoModal({
  isOpen,
  produtoId,
  onClose,
  onCreated,
  autoCloseOnCreate = false,
  initialValues,
}: ProdutoModalProps) {
  const queryClient = useQueryClient();
  const formId = useId();
  const tabDadosId = useId();
  const tabFornecedoresId = useId();
  const tabHistoricoId = useId();

  const [activeTab, setActiveTab] = useState<ProdutoTabKey>('dados');
  const [codigoErp, setCodigoErp] = useState('');
  const [codigoFabricante, setCodigoFabricante] = useState('');
  const [ean, setEan] = useState('');
  const [marca, setMarca] = useState('');
  const [descricao, setDescricao] = useState('');
  const [aplicacao, setAplicacao] = useState('');
  const [unidade, setUnidade] = useState('UN');
  const [estoqueMinimo, setEstoqueMinimo] = useState('');
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [createdNotice, setCreatedNotice] = useState(false);

  const isEditing = Boolean(produtoId);

  const detalheQuery = useQuery({
    queryKey: ['produto', produtoId],
    queryFn: () => apiFetch<{ produto: ProdutoDetalhe }>(`/api/produtos/${produtoId}`),
    enabled: isOpen && Boolean(produtoId),
  });

  const produtoDetalhe = detalheQuery.data?.produto ?? null;

  useEffect(() => {
    if (!isOpen) return;
    setActiveTab('dados');
    setSubmitError(null);
    setCreatedNotice(false);
    if (!produtoId) {
      setCodigoErp(initialValues?.codigoErp ?? '');
      setCodigoFabricante(initialValues?.codigoFabricante ?? '');
      setEan(initialValues?.ean ?? '');
      setMarca(initialValues?.marca ?? '');
      setDescricao(initialValues?.descricao ?? '');
      setAplicacao('');
      setUnidade(initialValues?.unidade || 'UN');
      setEstoqueMinimo('');
    }
  }, [isOpen, produtoId, initialValues]);

  useEffect(() => {
    if (!isOpen || !produtoDetalhe) return;
    setCodigoErp(produtoDetalhe.codigoErp ?? '');
    setCodigoFabricante(produtoDetalhe.codigoFabricante ?? '');
    setEan(produtoDetalhe.ean ?? '');
    setMarca(produtoDetalhe.marca ?? '');
    setDescricao(produtoDetalhe.descricao);
    setAplicacao(produtoDetalhe.aplicacao ?? '');
    setUnidade(produtoDetalhe.unidade || 'UN');
    setEstoqueMinimo(
      produtoDetalhe.estoqueMinimo !== null && produtoDetalhe.estoqueMinimo !== undefined
        ? String(produtoDetalhe.estoqueMinimo)
        : '',
    );
  }, [isOpen, produtoDetalhe]);

  const mutation = useMutation({
    mutationFn: async (payload: ProdutoPayload) => {
      if (produtoId) {
        return apiFetch<{ produto: Produto }>(`/api/produtos/${produtoId}`, {
          method: 'PUT',
          body: payload,
        });
      }
      return apiFetch<{ produto: Produto }>('/api/produtos', {
        method: 'POST',
        body: payload,
      });
    },
    onSuccess: (data) => {
      void queryClient.invalidateQueries({ queryKey: ['produtos'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      if (produtoId) {
        void queryClient.invalidateQueries({ queryKey: ['produto', produtoId] });
        onClose();
      } else if (onCreated && !autoCloseOnCreate) {
        setCreatedNotice(true);
        setActiveTab('fornecedores');
        onCreated(data.produto);
      } else {
        onCreated?.(data.produto);
        onClose();
      }
    },
    onError: (error) => {
      setSubmitError(
        error instanceof ApiError ? error.message : 'Erro ao salvar produto.',
      );
    },
  });

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitError(null);
    if (descricao.trim().length < 2) {
      setSubmitError('A descrição do produto deve ter ao menos 2 caracteres.');
      return;
    }
    let parsedEstoqueMinimo: number | null = null;
    if (estoqueMinimo.trim().length > 0) {
      const parsed = Number(estoqueMinimo.replace(',', '.'));
      if (!Number.isFinite(parsed) || parsed < 0) {
        setSubmitError('O estoque mínimo deve ser um número maior ou igual a zero.');
        return;
      }
      parsedEstoqueMinimo = parsed;
    }
    mutation.mutate({
      codigoErp: codigoErp.trim() || null,
      codigoFabricante: codigoFabricante.trim() || null,
      ean: ean.trim() || null,
      marca: marca.trim() || null,
      descricao: descricao.trim(),
      aplicacao: aplicacao.trim() || null,
      unidade: unidade.trim().toUpperCase() || 'UN',
      estoqueMinimo: parsedEstoqueMinimo,
    });
  };

  return (
    <ModalDialog
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? 'Editar Produto' : 'Novo Produto'}
      subtitle={
        isEditing && produtoDetalhe
          ? produtoDetalhe.codigoErp
            ? `Código ERP: ${produtoDetalhe.codigoErp}`
            : 'Peça avulsa (sem Código ERP)'
          : 'Cadastre uma nova peça ou vincule posteriormente ao Código ERP.'
      }
      size="xl"
      footer={
        activeTab === 'dados' ? (
          <>
            <button
              type="button"
              onClick={onClose}
              className="min-h-10 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              Cancelar
            </button>
            <button
              type="submit"
              form={formId}
              disabled={mutation.isPending || (isEditing && detalheQuery.isLoading)}
              className="min-h-10 rounded-lg bg-brand-600 px-5 text-sm font-semibold text-brand-fg shadow-xs transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60 dark:hover:bg-brand-500"
            >
              {mutation.isPending
                ? 'Salvando...'
                : isEditing
                  ? 'Salvar Alterações'
                  : 'Cadastrar Produto'}
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={onClose}
            className="min-h-10 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            Fechar
          </button>
        )
      }
    >
      <ProdutoModalTabs
        activeTab={activeTab}
        isEditing={isEditing}
        tabDadosId={tabDadosId}
        tabFornecedoresId={tabFornecedoresId}
        tabHistoricoId={tabHistoricoId}
        fornecedoresCount={produtoDetalhe?.fornecedores.length ?? 0}
        onSelectTab={setActiveTab}
      />

      {!isEditing && (
        <p className="mb-4 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-300">
          Salve os dados gerais primeiro para liberar a aba de{' '}
          <strong className="font-semibold text-slate-800 dark:text-slate-100">
            Códigos por Fornecedor
          </strong>.
        </p>
      )}

      {createdNotice && activeTab === 'fornecedores' && (
        <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800 dark:border-emerald-800/70 dark:bg-emerald-950/50 dark:text-emerald-300">
          Produto cadastrado! Agora você já pode vincular códigos de fornecedores abaixo ou fechar a janela.
        </div>
      )}

      <div role="tabpanel" aria-labelledby={tabDadosId} hidden={activeTab !== 'dados'}>
        {isEditing && detalheQuery.isLoading ? (
          <div className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
            Carregando dados do produto...
          </div>
        ) : (
          <ProdutoDadosForm
            formId={formId}
            isEditing={isEditing}
            codigoErp={codigoErp}
            onCodigoErpChange={(val) => {
              setCodigoErp(val);
              if (submitError) setSubmitError(null);
            }}
            codigoFabricante={codigoFabricante}
            onCodigoFabricanteChange={setCodigoFabricante}
            ean={ean}
            onEanChange={setEan}
            marca={marca}
            onMarcaChange={setMarca}
            descricao={descricao}
            onDescricaoChange={(val) => {
              setDescricao(val);
              if (submitError) setSubmitError(null);
            }}
            aplicacao={aplicacao}
            onAplicacaoChange={setAplicacao}
            unidade={unidade}
            onUnidadeChange={setUnidade}
            estoqueMinimo={estoqueMinimo}
            onEstoqueMinimoChange={(val) => {
              setEstoqueMinimo(val);
              if (submitError) setSubmitError(null);
            }}
            submitError={submitError}
            produtoDetalhe={produtoDetalhe}
            onSubmit={handleSubmit}
          />
        )}
      </div>

      {isEditing && produtoId && (
        <div role="tabpanel" aria-labelledby={tabFornecedoresId} hidden={activeTab !== 'fornecedores'}>
          {detalheQuery.isLoading ? (
            <div className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
              Carregando vínculos de fornecedores...
            </div>
          ) : (
            <ProdutoFornecedoresTab
              produtoId={produtoId}
              fornecedores={produtoDetalhe?.fornecedores ?? []}
            />
          )}
        </div>
      )}

      {isEditing && produtoId && (
        <div role="tabpanel" aria-labelledby={tabHistoricoId} hidden={activeTab !== 'historico'}>
          <ProdutoHistoricoPrecosTab
            produtoId={produtoId}
            unidade={produtoDetalhe?.unidade || unidade || 'UN'}
            isActive={isOpen && activeTab === 'historico'}
            onNavigate={onClose}
          />
        </div>
      )}
    </ModalDialog>
  );
}
