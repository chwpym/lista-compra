import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Lock } from 'lucide-react';
import { ModalDialog } from '@/components/ModalDialog';
import { ProdutoFornecedoresTab } from '@/components/ProdutoFornecedoresTab';
import { ApiError, apiFetch } from '@/lib/api';
import { formatCurrencyBr, formatDecimalBr } from '@/lib/formatters';
import type { Produto, ProdutoDetalhe, ProdutoPayload } from '@/types/produtos';

interface ProdutoModalProps {
  isOpen: boolean;
  produtoId: string | null;
  onClose: () => void;
  onCreated?: (produto: Produto) => void;
}

type TabKey = 'dados' | 'fornecedores';

export function ProdutoModal({
  isOpen,
  produtoId,
  onClose,
  onCreated,
}: ProdutoModalProps) {
  const queryClient = useQueryClient();
  const formId = useId();
  const tabDadosId = useId();
  const tabFornecedoresId = useId();
  const tabDadosRef = useRef<HTMLButtonElement>(null);
  const tabFornecedoresRef = useRef<HTMLButtonElement>(null);

  const [activeTab, setActiveTab] = useState<TabKey>('dados');
  const [codigoErp, setCodigoErp] = useState('');
  const [codigoFabricante, setCodigoFabricante] = useState('');
  const [ean, setEan] = useState('');
  const [marca, setMarca] = useState('');
  const [descricao, setDescricao] = useState('');
  const [aplicacao, setAplicacao] = useState('');
  const [unidade, setUnidade] = useState('UN');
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
      setCodigoErp('');
      setCodigoFabricante('');
      setEan('');
      setMarca('');
      setDescricao('');
      setAplicacao('');
      setUnidade('UN');
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || !produtoDetalhe) return;
    setCodigoErp(produtoDetalhe.codigoErp ?? '');
    setCodigoFabricante(produtoDetalhe.codigoFabricante ?? '');
    setEan(produtoDetalhe.ean ?? '');
    setMarca(produtoDetalhe.marca ?? '');
    setDescricao(produtoDetalhe.descricao);
    setAplicacao(produtoDetalhe.aplicacao ?? '');
    setUnidade(produtoDetalhe.unidade || 'UN');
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
      if (produtoId) {
        void queryClient.invalidateQueries({ queryKey: ['produto', produtoId] });
        onClose();
      } else if (onCreated) {
        setCreatedNotice(true);
        setActiveTab('fornecedores');
        onCreated(data.produto);
      } else {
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

    mutation.mutate({
      codigoErp: codigoErp.trim() || null,
      codigoFabricante: codigoFabricante.trim() || null,
      ean: ean.trim() || null,
      marca: marca.trim() || null,
      descricao: descricao.trim(),
      aplicacao: aplicacao.trim() || null,
      unidade: unidade.trim().toUpperCase() || 'UN',
    });
  };

  const handleTabKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!isEditing) return;
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      const next: TabKey = activeTab === 'dados' ? 'fornecedores' : 'dados';
      setActiveTab(next);
      if (next === 'dados') {
        tabDadosRef.current?.focus();
      } else {
        tabFornecedoresRef.current?.focus();
      }
    }
  };

  const fornecedoresCount = produtoDetalhe?.fornecedores.length ?? 0;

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
              className="min-h-10 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
            >
              Cancelar
            </button>
            <button
              type="submit"
              form={formId}
              disabled={mutation.isPending || (isEditing && detalheQuery.isLoading)}
              className="min-h-10 rounded-lg bg-amber-500 px-5 text-sm font-semibold text-slate-950 shadow-xs transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-60"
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
            className="min-h-10 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
          >
            Fechar
          </button>
        )
      }
    >
      {/* Abas */}
      <div
        role="tablist"
        aria-label="Seções do produto"
        onKeyDown={handleTabKeyDown}
        className="mb-5 flex gap-1 overflow-x-auto border-b border-slate-200"
      >
        <button
          ref={tabDadosRef}
          id={tabDadosId}
          type="button"
          role="tab"
          aria-selected={activeTab === 'dados'}
          tabIndex={activeTab === 'dados' ? 0 : -1}
          onClick={() => setActiveTab('dados')}
          className={`AppTabs-tab shrink-0 px-4 py-2.5 text-sm font-semibold transition ${
            activeTab === 'dados'
              ? 'text-amber-700'
              : 'text-slate-600 hover:text-slate-900'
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
            if (isEditing) setActiveTab('fornecedores');
          }}
          className={`AppTabs-tab inline-flex shrink-0 items-center gap-2 px-4 py-2.5 text-sm font-semibold transition ${
            !isEditing
              ? 'cursor-not-allowed text-slate-400'
              : activeTab === 'fornecedores'
                ? 'text-amber-700'
                : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <span>Códigos por Fornecedor</span>
          {isEditing ? (
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-700">
              {fornecedoresCount}
            </span>
          ) : (
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
          )}
        </button>
      </div>

      {!isEditing && (
        <p className="mb-4 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600">
          Salve os dados gerais primeiro para liberar a aba de{' '}
          <strong className="font-semibold text-slate-800">Códigos por Fornecedor</strong>.
        </p>
      )}

      {createdNotice && activeTab === 'fornecedores' && (
        <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
          Produto cadastrado! Agora você já pode vincular códigos de fornecedores abaixo ou fechar a janela.
        </div>
      )}

      {/* Painel 1: Dados Gerais */}
      <div
        role="tabpanel"
        aria-labelledby={tabDadosId}
        hidden={activeTab !== 'dados'}
      >
        {isEditing && detalheQuery.isLoading ? (
          <div className="py-10 text-center text-sm text-slate-500">
            Carregando dados do produto...
          </div>
        ) : (
          <form id={formId} onSubmit={handleSubmit} className="space-y-4">
            {submitError && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-700"
              >
                {submitError}
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label
                  htmlFor={`${formId}-codigo-erp`}
                  className="mb-1.5 block text-sm font-semibold text-slate-700"
                >
                  Código ERP
                </label>
                <input
                  id={`${formId}-codigo-erp`}
                  type="text"
                  value={codigoErp}
                  onChange={(event) => {
                    setCodigoErp(event.target.value);
                    if (submitError) setSubmitError(null);
                  }}
                  placeholder="Opcional (peça avulsa)"
                  className="min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 font-mono text-sm text-slate-900"
                />
              </div>

              <div>
                <label
                  htmlFor={`${formId}-codigo-fab`}
                  className="mb-1.5 block text-sm font-semibold text-slate-700"
                >
                  Código Fabricante
                </label>
                <input
                  id={`${formId}-codigo-fab`}
                  type="text"
                  value={codigoFabricante}
                  onChange={(event) => setCodigoFabricante(event.target.value)}
                  placeholder="Ex.: W712/95"
                  className="min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 font-mono text-sm text-slate-900"
                />
              </div>

              <div>
                <label
                  htmlFor={`${formId}-ean`}
                  className="mb-1.5 block text-sm font-semibold text-slate-700"
                >
                  EAN / GTIN
                </label>
                <input
                  id={`${formId}-ean`}
                  type="text"
                  inputMode="numeric"
                  value={ean}
                  onChange={(event) => setEan(event.target.value)}
                  placeholder="Código de barras"
                  className="min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 font-mono text-sm text-slate-900"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-[12rem_1fr_7rem]">
              <div>
                <label
                  htmlFor={`${formId}-marca`}
                  className="mb-1.5 block text-sm font-semibold text-slate-700"
                >
                  Marca
                </label>
                <input
                  id={`${formId}-marca`}
                  type="text"
                  value={marca}
                  onChange={(event) => setMarca(event.target.value)}
                  placeholder="Ex.: MANN, BOSCH"
                  className="min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900"
                />
              </div>

              <div>
                <label
                  htmlFor={`${formId}-descricao`}
                  className="mb-1.5 block text-sm font-semibold text-slate-700"
                >
                  Descrição{' '}
                  <span aria-hidden="true" className="text-red-600">
                    *
                  </span>
                </label>
                <input
                  id={`${formId}-descricao`}
                  type="text"
                  required
                  autoFocus={!isEditing}
                  value={descricao}
                  onChange={(event) => {
                    setDescricao(event.target.value);
                    if (submitError) setSubmitError(null);
                  }}
                  placeholder="Ex.: FILTRO OLEO MOTOR"
                  className="min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900"
                />
              </div>

              <div>
                <label
                  htmlFor={`${formId}-unidade`}
                  className="mb-1.5 block text-sm font-semibold text-slate-700"
                >
                  UN
                </label>
                <input
                  id={`${formId}-unidade`}
                  type="text"
                  maxLength={10}
                  value={unidade}
                  onChange={(event) => setUnidade(event.target.value.toUpperCase())}
                  placeholder="UN"
                  className="min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-center font-mono text-sm uppercase text-slate-900"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor={`${formId}-aplicacao`}
                className="mb-1.5 block text-sm font-semibold text-slate-700"
              >
                Aplicação (Veículo / Montadora)
              </label>
              <input
                id={`${formId}-aplicacao`}
                type="text"
                value={aplicacao}
                onChange={(event) => setAplicacao(event.target.value)}
                placeholder="Ex.: GOL / FOX / POLO 1.0 1.6 EA111"
                className="min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900"
              />
            </div>

            {/* Referência somente leitura do ERP */}
            {isEditing &&
              produtoDetalhe &&
              (produtoDetalhe.estoqueErp !== null ||
                produtoDetalhe.precoVendaErp !== null ||
                produtoDetalhe.custoMedioErp !== null) && (
                <section
                  aria-label="Dados de referência importados do ERP"
                  className="rounded-xl border border-slate-200 bg-slate-50 p-3.5"
                >
                  <p className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-600">
                    Referência ERP (somente leitura)
                  </p>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2">
                      <span className="block text-[11px] font-medium text-slate-500">
                        Estoque ERP
                      </span>
                      <span className="text-sm font-bold text-slate-900">
                        {formatDecimalBr(produtoDetalhe.estoqueErp, 3)} {produtoDetalhe.unidade}
                      </span>
                    </div>
                    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2">
                      <span className="block text-[11px] font-medium text-slate-500">
                        Preço Venda ERP
                      </span>
                      <span className="text-sm font-bold text-slate-900">
                        {formatCurrencyBr(produtoDetalhe.precoVendaErp)}
                      </span>
                    </div>
                    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2">
                      <span className="block text-[11px] font-medium text-slate-500">
                        Custo Médio ERP
                      </span>
                      <span className="text-sm font-bold text-slate-900">
                        {formatCurrencyBr(produtoDetalhe.custoMedioErp)}
                      </span>
                    </div>
                  </div>
                </section>
              )}
          </form>
        )}
      </div>

      {/* Painel 2: Códigos por Fornecedor */}
      {isEditing && produtoId && (
        <div
          role="tabpanel"
          aria-labelledby={tabFornecedoresId}
          hidden={activeTab !== 'fornecedores'}
        >
          {detalheQuery.isLoading ? (
            <div className="py-10 text-center text-sm text-slate-500">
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
    </ModalDialog>
  );
}
