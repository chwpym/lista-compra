import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ClipboardList, ShoppingCart } from 'lucide-react';
import { EditarListaItemModal } from '@/components/EditarListaItemModal';
import { GerarPedidoModal } from '@/components/GerarPedidoModal';
import { Pagination } from '@/components/Pagination';
import { ProdutoModal } from '@/components/ProdutoModal';
import { ListaFilterTabs } from '@/components/lista-compra/ListaFilterTabs';
import { ListaItemsCards } from '@/components/lista-compra/ListaItemsCards';
import { ListaItemsTable } from '@/components/lista-compra/ListaItemsTable';
import { ListaQuickAddBar } from '@/components/lista-compra/ListaQuickAddBar';
import { ListaSelectionBar } from '@/components/lista-compra/ListaSelectionBar';
import { SelecionarProdutosModal } from '@/components/lista-compra/SelecionarProdutosModal';
import { SugestoesReposicaoModal } from '@/components/produtos/SugestoesReposicaoModal';
import { useEmpresa } from '@/contexts/EmpresaContext';
import { useListaCompraController } from '@/hooks/useListaCompraController';
import { ApiError } from '@/lib/api';
import type { ListaCompraItem } from '@/types/lista-compra';

export function ListaCompraPage() {
  const { empresaAtiva } = useEmpresa();
  const empresaId = empresaAtiva?.id ?? '';
  const navigate = useNavigate();

  const ctrl = useListaCompraController(empresaId);
  const [editingItem, setEditingItem] = useState<ListaCompraItem | null>(null);
  const [gerarPedidoOpen, setGerarPedidoOpen] = useState(false);
  const [buscarCatalogoOpen, setBuscarCatalogoOpen] = useState(false);
  const [novoProdutoOpen, setNovoProdutoOpen] = useState(false);
  const [reposicaoOpen, setReposicaoOpen] = useState(false);

  return (
    <div className={`space-y-4 ${ctrl.selectedCount > 0 ? 'pb-24' : ''}`}>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
            Lista a Comprar (Caderno Digital)
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Lance rapidamente faltas do balcão, encomendas de clientes e selecione itens para
            gerar pedidos por fornecedor.
          </p>
        </div>

        <Link
          to="/pedidos"
          className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 text-sm font-semibold text-slate-700 shadow-xs transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
        >
          <ShoppingCart className="h-4 w-4 text-amber-600 dark:text-amber-400" aria-hidden="true" />
          <span>Ver Pedidos</span>
        </Link>
      </div>

      <ListaQuickAddBar
        descricaoLivreInputRef={ctrl.descricaoLivreInputRef}
        modoAvulso={ctrl.modoAvulso}
        onToggleModoAvulso={ctrl.toggleModoAvulso}
        onOpenBuscarCatalogo={() => setBuscarCatalogoOpen(true)}
        onOpenNovoProduto={() => setNovoProdutoOpen(true)}
        onOpenReposicao={() => setReposicaoOpen(true)}
        codigoLivre={ctrl.codigoLivre}
        onCodigoLivreChange={ctrl.setCodigoLivre}
        marcaLivre={ctrl.marcaLivre}
        onMarcaLivreChange={ctrl.setMarcaLivre}
        descricaoLivre={ctrl.descricaoLivre}
        onDescricaoLivreChange={ctrl.setDescricaoLivre}
        aplicacaoLivre={ctrl.aplicacaoLivre}
        onAplicacaoLivreChange={ctrl.setAplicacaoLivre}
        cadastrarProduto={ctrl.cadastrarProduto}
        onCadastrarProdutoChange={ctrl.setCadastrarProduto}
        quantidade={ctrl.quantidade}
        onQuantidadeChange={ctrl.setQuantidade}
        urgente={ctrl.urgente}
        onUrgenteChange={ctrl.setUrgente}
        observacao={ctrl.observacao}
        onObservacaoChange={ctrl.setObservacao}
        isSubmitting={ctrl.isCreating}
        disabled={!empresaId}
        entryError={ctrl.entryError}
        entryFeedback={ctrl.entryFeedback}
        onSubmit={ctrl.handleQuickAdd}
      />

      <ListaFilterTabs
        statusFilter={ctrl.statusFilter}
        onStatusChange={ctrl.setStatusFilter}
        searchText={ctrl.searchText}
        onSearchChange={ctrl.setSearchText}
        onlyUrgentes={ctrl.onlyUrgentes}
        onToggleUrgentes={ctrl.toggleUrgentes}
        resumo={ctrl.resumo}
      />

      {ctrl.actionError && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:border-red-900/70 dark:bg-red-950/60 dark:text-red-300"
        >
          {ctrl.actionError}
        </div>
      )}

      {ctrl.listaQuery.isError && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700 dark:border-red-900/70 dark:bg-red-950/60 dark:text-red-300"
        >
          {ctrl.listaQuery.error instanceof ApiError
            ? ctrl.listaQuery.error.message
            : 'Erro ao carregar a lista de compras.'}
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
        {ctrl.listaQuery.isLoading ? (
          <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
            Carregando lista a comprar...
          </div>
        ) : ctrl.items.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 p-10 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500">
              <ClipboardList className="h-6 w-6" aria-hidden="true" />
            </div>
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
              Nenhum item encontrado nesta visualização
            </p>
            <p className="max-w-md text-xs text-slate-500 dark:text-slate-400">
              Clique em &quot;+ Buscar no Catálogo&quot; ou &quot;+ Item Avulso&quot; acima para
              lançar peças faltantes.
            </p>
          </div>
        ) : (
          <>
            <ListaItemsTable
              items={ctrl.items}
              selectableCount={ctrl.selectableCount}
              allPageSelected={ctrl.allPageSelected}
              selectedById={ctrl.selectedById}
              confirmCancelId={ctrl.confirmCancelId}
              isCanceling={ctrl.isCanceling}
              onToggleSelectAll={ctrl.toggleSelectAllPage}
              onToggleSelectItem={ctrl.toggleSelectItem}
              onEditItem={setEditingItem}
              onRequestCancel={ctrl.setConfirmCancelId}
              onConfirmCancel={ctrl.confirmCancelItem}
            />

            <ListaItemsCards
              items={ctrl.items}
              selectableCount={ctrl.selectableCount}
              allPageSelected={ctrl.allPageSelected}
              selectedById={ctrl.selectedById}
              confirmCancelId={ctrl.confirmCancelId}
              isCanceling={ctrl.isCanceling}
              onToggleSelectAll={ctrl.toggleSelectAllPage}
              onToggleSelectItem={ctrl.toggleSelectItem}
              onEditItem={setEditingItem}
              onRequestCancel={ctrl.setConfirmCancelId}
              onConfirmCancel={ctrl.confirmCancelItem}
            />

            <Pagination
              pagination={ctrl.pagination}
              onPageChange={ctrl.setPage}
              isLoading={ctrl.listaQuery.isFetching}
            />
          </>
        )}
      </div>

      <ListaSelectionBar
        selectedCount={ctrl.selectedCount}
        onClearSelection={ctrl.clearSelection}
        onGenerateOrder={() => setGerarPedidoOpen(true)}
      />

      <EditarListaItemModal item={editingItem} onClose={() => setEditingItem(null)} />

      <SelecionarProdutosModal
        isOpen={buscarCatalogoOpen}
        empresaId={empresaId}
        onClose={() => setBuscarCatalogoOpen(false)}
        onAdded={(total) => {
          ctrl.setEntryFeedback(`${total} item(ns) adicionado(s) à lista a comprar.`);
        }}
      />

      <ProdutoModal
        isOpen={novoProdutoOpen}
        produtoId={null}
        autoCloseOnCreate
        onClose={() => setNovoProdutoOpen(false)}
        onCreated={(created) => {
          ctrl.setEntryFeedback(`Produto "${created.descricao}" cadastrado no catálogo.`);
        }}
      />

      <SugestoesReposicaoModal
        isOpen={reposicaoOpen}
        empresaId={empresaId}
        onClose={() => setReposicaoOpen(false)}
      />

      <GerarPedidoModal
        isOpen={gerarPedidoOpen}
        empresaId={empresaId}
        selectedItems={ctrl.selectedList}
        onClose={() => setGerarPedidoOpen(false)}
        onRemoveListaItem={ctrl.removeFromSelection}
        onSuccess={(pedido) => {
          ctrl.clearSelection();
          setGerarPedidoOpen(false);
          navigate(`/pedidos/${pedido.id}`, { state: { justCreated: true } });
        }}
      />
    </div>
  );
}
