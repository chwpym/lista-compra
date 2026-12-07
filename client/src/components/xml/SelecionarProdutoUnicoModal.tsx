import { useEffect, useState, type FormEvent } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Check, Package, Plus, Search } from 'lucide-react';
import { ModalDialog } from '@/components/ModalDialog';
import { Pagination } from '@/components/Pagination';
import { apiFetch } from '@/lib/api';
import type { Produto, ProdutosListResponse } from '@/types/produtos';

interface SelecionarProdutoUnicoModalProps {
  isOpen: boolean;
  tituloItemXml?: string;
  onClose: () => void;
  onSelect: (produto: Produto) => void;
  onOpenCadastroRapido: () => void;
}

export function SelecionarProdutoUnicoModal({
  isOpen,
  tituloItemXml,
  onClose,
  onSelect,
  onOpenCadastroRapido,
}: SelecionarProdutoUnicoModalProps) {
  const [inputText, setInputText] = useState('');
  const [startsWithInput, setStartsWithInput] = useState(false);
  const [appliedSearch, setAppliedSearch] = useState<{
    q: string;
    startsWith: boolean;
  } | null>(null);
  const [page, setPage] = useState(1);

  useEffect(() => {
    if (!isOpen) return;
    setInputText('');
    setStartsWithInput(false);
    setAppliedSearch(null);
    setPage(1);
  }, [isOpen]);

  const produtosQuery = useQuery({
    queryKey: ['produtos-xml-selecao', appliedSearch, page],
    queryFn: async () => {
      const params = new URLSearchParams({
        ativo: 'true',
        page: String(page),
        pageSize: '20',
        modoBusca: appliedSearch?.startsWith ? 'startsWith' : 'contains',
      });
      if (appliedSearch?.q) params.set('q', appliedSearch.q);
      return apiFetch<ProdutosListResponse>(`/api/produtos?${params.toString()}`);
    },
    enabled: isOpen && appliedSearch !== null,
    placeholderData: keepPreviousData,
  });

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    setAppliedSearch({ q: inputText.trim(), startsWith: startsWithInput });
    setPage(1);
  };

  const items = produtosQuery.data?.items ?? [];
  const pagination = produtosQuery.data?.pagination ?? {
    page,
    pageSize: 20,
    total: 0,
    totalPages: 1,
  };

  return (
    <ModalDialog
      isOpen={isOpen}
      onClose={onClose}
      title="Selecionar Produto do Sistema"
      subtitle={
        tituloItemXml
          ? `Vincular ao item da NF-e: ${tituloItemXml}`
          : 'Pesquise por código, EAN, marca ou descrição e clique em Selecionar.'
      }
      size="xl"
      footer={
        <div className="flex w-full flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenCadastroRapido();
            }}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-800 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
          >
            <Plus className="h-4 w-4 text-brand-600 dark:text-brand-400" aria-hidden="true" />
            <span>Cadastrar Rápido</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="min-h-10 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            Cancelar
          </button>
        </div>
      }
    >
      <div className="space-y-4">
        <form onSubmit={handleSubmit} className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500"
              aria-hidden="true"
            />
            <input
              type="search"
              autoFocus
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Código ERP, fabricante, EAN, marca, descrição ou aplicação..."
              aria-label="Pesquisar produto no catálogo"
              className="min-h-11 w-full rounded-lg border border-slate-300 bg-white pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
            />
          </div>

          <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-700 select-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
            <input
              type="checkbox"
              checked={startsWithInput}
              onChange={(e) => setStartsWithInput(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 accent-brand-600"
            />
            <span>Começa com</span>
          </label>

          <button
            type="submit"
            disabled={produtosQuery.isFetching}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
            <span>Buscar</span>
          </button>
        </form>

        <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800">
          {appliedSearch === null ? (
            <div className="flex flex-col items-center justify-center gap-2 p-10 text-center">
              <Search className="h-7 w-7 text-slate-400 dark:text-slate-500" aria-hidden="true" />
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                Pesquisa sob demanda
              </p>
              <p className="max-w-md text-xs text-slate-500 dark:text-slate-400">
                Digite um termo e clique em <strong>Buscar</strong> (ou pressione{' '}
                <strong>Enter</strong>) para localizar a peça no catálogo.
              </p>
            </div>
          ) : produtosQuery.isLoading ? (
            <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
              Buscando peças...
            </div>
          ) : items.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 p-10 text-center">
              <Package className="h-7 w-7 text-slate-400 dark:text-slate-500" aria-hidden="true" />
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                Nenhum produto encontrado
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Tente outro termo ou use <strong>Cadastrar Rápido</strong> abaixo.
              </p>
            </div>
          ) : (
            <>
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {items.map((produto) => (
                  <li
                    key={produto.id}
                    className="flex flex-col gap-2 px-4 py-3 transition hover:bg-slate-50 dark:hover:bg-slate-800/50 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        {produto.codigoErp && (
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-bold text-slate-800 tabular-nums dark:bg-slate-800 dark:text-slate-200">
                            ERP {produto.codigoErp}
                          </span>
                        )}
                        {produto.marca && (
                          <span className="text-xs font-bold uppercase text-brand-700 dark:text-brand-400">
                            {produto.marca}
                          </span>
                        )}
                        <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {produto.descricao}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                        {produto.codigoFabricante && (
                          <span>Fab.: {produto.codigoFabricante}</span>
                        )}
                        {produto.ean && <span>EAN: {produto.ean}</span>}
                        <span>UN: {produto.unidade}</span>
                        {produto.aplicacao && (
                          <span className="truncate">Aplic.: {produto.aplicacao}</span>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onSelect(produto)}
                      className="inline-flex min-h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-brand-600 px-3.5 text-xs font-semibold text-brand-fg transition hover:bg-brand-700 dark:hover:bg-brand-500"
                    >
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Selecionar</span>
                    </button>
                  </li>
                ))}
              </ul>
              <Pagination
                pagination={pagination}
                onPageChange={setPage}
                isLoading={produtosQuery.isFetching}
              />
            </>
          )}
        </div>
      </div>
    </ModalDialog>
  );
}
