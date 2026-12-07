import { useMemo, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft, CheckCircle2 } from 'lucide-react';
import { ProdutoModal } from '@/components/ProdutoModal';
import { ConfirmarConferenciaModal } from '@/components/xml/ConfirmarConferenciaModal';
import { SelecionarProdutoUnicoModal } from '@/components/xml/SelecionarProdutoUnicoModal';
import { XmlConferenciaHeader } from '@/components/xml/XmlConferenciaHeader';
import { XmlConferenciaResumoBanner } from '@/components/xml/XmlConferenciaResumoBanner';
import { XmlDeParaTable } from '@/components/xml/XmlDeParaTable';
import { useEmpresa } from '@/contexts/EmpresaContext';
import { useXmlConferencia } from '@/hooks/useXmlConferencia';
import { ApiError } from '@/lib/api';
import type {
  AcaoSaldo,
  ConfirmarXmlResponse,
  XmlItemDetalhe,
} from '@/types/xml';

export function XmlConferenciaPage() {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const { empresaAtiva } = useEmpresa();
  const empresaId = empresaAtiva?.id ?? '';

  const locationState = (location.state ?? {}) as {
    fornecedorCriadoAutomaticamente?: boolean;
  };

  const [ignorados, setIgnorados] = useState<Set<string>>(() => new Set());
  const [selecionarItem, setSelecionarItem] = useState<XmlItemDetalhe | null>(null);
  const [cadastrarItem, setCadastrarItem] = useState<XmlItemDetalhe | null>(null);
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const [resumoConcluido, setResumoConcluido] = useState<ConfirmarXmlResponse | null>(null);

  const { xmlQuery, patchPedidoMutation, patchItemMutation, confirmarMutation } =
    useXmlConferencia({
      xmlId: id,
      empresaId,
      onItemLinked: (itemId) => {
        setIgnorados((prev) => {
          if (!prev.has(itemId)) return prev;
          const next = new Set(prev);
          next.delete(itemId);
          return next;
        });
      },
      onActionError: setActionError,
      onConfirmSuccess: (res) => {
        setConfirmModalOpen(false);
        setResumoConcluido(res);
      },
      onConfirmError: setConfirmError,
    });

  const xml = xmlQuery.data?.xml;

  const sugerirPedidoItemId = (produtoId: string): string | null | undefined => {
    if (!xml?.pedido) return undefined;
    const candidatos = xml.pedido.itens.filter((pi) => pi.produtoId === produtoId);
    const escolhido = candidatos.find((pi) => pi.saldoFaltante > 0) ?? candidatos[0];
    return escolhido ? escolhido.id : null;
  };

  const vincularProduto = (item: XmlItemDetalhe, produtoId: string, fator?: number) => {
    patchItemMutation.mutate({
      itemId: item.id,
      produtoId,
      pedidoItemId: item.pedidoItemId ?? sugerirPedidoItemId(produtoId),
      fatorConversao: fator ?? item.fatorConversao,
    });
  };

  const cadastroInicial = useMemo(() => {
    if (!cadastrarItem) return undefined;
    return {
      descricao: cadastrarItem.xProd,
      ean: cadastrarItem.cEan ?? '',
      unidade: cadastrarItem.uCom || 'UN',
      codigoFabricante: cadastrarItem.cProd,
    };
  }, [cadastrarItem]);

  if (xmlQuery.isLoading) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
        Carregando conferência da NF-e...
      </div>
    );
  }

  if (xmlQuery.isError || !xml) {
    return (
      <div className="space-y-4">
        <Link
          to="/xml"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Voltar para Notas Importadas</span>
        </Link>
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm font-medium text-red-800 dark:border-red-900/70 dark:bg-red-950/60 dark:text-red-300"
        >
          {xmlQuery.error instanceof ApiError
            ? xmlQuery.error.message
            : 'NF-e não encontrada.'}
        </div>
      </div>
    );
  }

  const readOnly = xml.status === 'CONFERIDO';
  const totalItens = xml.itens.length;
  const resolvidos = xml.itens.filter(
    (item) => Boolean(item.produtoId) || ignorados.has(item.id),
  ).length;
  const todosResolvidos = totalItens > 0 && resolvidos === totalItens;

  const handleConfirmarConferencia = (
    decisoesSaldo: Array<{ pedidoItemId: string; acao: AcaoSaldo }>,
  ) => {
    setConfirmError(null);
    confirmarMutation.mutate({
      empresaId: xml.empresaId,
      itens: xml.itens.map((item) => {
        const ignorar = ignorados.has(item.id);
        return {
          xmlItemId: item.id,
          produtoId: ignorar ? null : item.produtoId,
          ignorar,
          pedidoItemId: ignorar ? null : item.pedidoItemId,
          fatorConversao: item.fatorConversao,
        };
      }),
      decisoesSaldo,
    });
  };

  return (
    <div className={readOnly ? 'space-y-4' : 'space-y-4 pb-24'}>
      <XmlConferenciaHeader
        xml={xml}
        fornecedorCriadoAviso={Boolean(
          locationState.fornecedorCriadoAutomaticamente || xml.fornecedorCriadoPeloXml,
        )}
        isUpdatingPedido={patchPedidoMutation.isPending}
        onChangePedido={(pedidoId) => patchPedidoMutation.mutate(pedidoId)}
      />

      {resumoConcluido && <XmlConferenciaResumoBanner resumo={resumoConcluido} />}

      {actionError && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800 dark:border-red-900/70 dark:bg-red-950/60 dark:text-red-300"
        >
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{actionError}</span>
        </div>
      )}

      <XmlDeParaTable
        itens={xml.itens}
        pedidoItens={xml.pedido?.itens ?? []}
        ignorados={ignorados}
        readOnly={readOnly}
        savingItemId={
          patchItemMutation.isPending ? (patchItemMutation.variables?.itemId ?? null) : null
        }
        actions={{
          onAceitarSugestao: (item) => {
            if (!item.sugestaoProduto) return;
            vincularProduto(
              item,
              item.sugestaoProduto.produto.id,
              item.sugestaoProduto.fatorConversaoSugerido,
            );
          },
          onAbrirSelecionar: setSelecionarItem,
          onAbrirCadastrar: setCadastrarItem,
          onRemoverVinculo: (item) =>
            patchItemMutation.mutate({
              itemId: item.id,
              produtoId: null,
              pedidoItemId: null,
              fatorConversao: 1,
            }),
          onToggleIgnorar: (itemId) =>
            setIgnorados((prev) => {
              const next = new Set(prev);
              if (next.has(itemId)) next.delete(itemId);
              else next.add(itemId);
              return next;
            }),
          onChangeFator: (item, fator) =>
            patchItemMutation.mutate({
              itemId: item.id,
              produtoId: item.produtoId,
              pedidoItemId: item.pedidoItemId,
              fatorConversao: fator,
            }),
          onChangePedidoItem: (item, pedidoItemId) =>
            patchItemMutation.mutate({
              itemId: item.id,
              produtoId: item.produtoId,
              pedidoItemId,
              fatorConversao: item.fatorConversao,
            }),
        }}
      />

      {!readOnly && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 px-4 py-3 shadow-lg backdrop-blur dark:border-slate-800 dark:bg-slate-900/95 lg:left-64">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-xs">
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-1 font-bold tabular-nums ${
                  todosResolvidos
                    ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/70 dark:text-emerald-300'
                    : 'bg-amber-100 text-amber-900 dark:bg-amber-950/70 dark:text-amber-300'
                }`}
              >
                {resolvidos} de {totalItens} itens resolvidos
              </span>
              {!todosResolvidos && (
                <span className="hidden text-slate-500 dark:text-slate-400 sm:inline">
                  Vincule ou ignore os itens restantes para liberar a confirmação.
                </span>
              )}
            </div>

            <button
              type="button"
              disabled={!todosResolvidos || patchItemMutation.isPending}
              onClick={() => {
                setConfirmError(null);
                setConfirmModalOpen(true);
              }}
              className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-brand-600 px-5 text-sm font-semibold text-brand-fg shadow-xs transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-50 dark:hover:bg-brand-500"
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>Confirmar Conferência</span>
            </button>
          </div>
        </div>
      )}

      <SelecionarProdutoUnicoModal
        isOpen={Boolean(selecionarItem)}
        tituloItemXml={
          selecionarItem ? `#${selecionarItem.numeroItemXml} — ${selecionarItem.xProd}` : undefined
        }
        onClose={() => setSelecionarItem(null)}
        onSelect={(produto) => {
          if (selecionarItem) vincularProduto(selecionarItem, produto.id);
          setSelecionarItem(null);
        }}
        onOpenCadastroRapido={() => {
          if (selecionarItem) setCadastrarItem(selecionarItem);
        }}
      />

      <ProdutoModal
        isOpen={Boolean(cadastrarItem)}
        produtoId={null}
        autoCloseOnCreate
        initialValues={cadastroInicial}
        onClose={() => setCadastrarItem(null)}
        onCreated={(created) => {
          if (cadastrarItem) vincularProduto(cadastrarItem, created.id);
          setCadastrarItem(null);
        }}
      />

      <ConfirmarConferenciaModal
        isOpen={confirmModalOpen}
        xml={xml}
        ignorados={ignorados}
        isSubmitting={confirmarMutation.isPending}
        errorMsg={confirmError}
        onClose={() => setConfirmModalOpen(false)}
        onConfirm={handleConfirmarConferencia}
      />
    </div>
  );
}
