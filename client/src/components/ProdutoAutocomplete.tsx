import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type RefObject,
} from 'react';
import { useQuery } from '@tanstack/react-query';
import { Package, Search, X } from 'lucide-react';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { apiFetch } from '@/lib/api';
import { formatDecimalBr } from '@/lib/formatters';
import type { Produto, ProdutosListResponse } from '@/types/produtos';

interface ProdutoAutocompleteProps {
  value: Produto | null;
  onSelect: (produto: Produto | null) => void;
  placeholder?: string;
  disabled?: boolean;
  inputRef?: RefObject<HTMLInputElement | null>;
  onAfterSelect?: () => void;
}

export function ProdutoAutocomplete({
  value,
  onSelect,
  placeholder = 'Buscar peça por código ERP, fabricante, EAN, marca, descrição ou veículo...',
  disabled = false,
  inputRef,
  onAfterSelect,
}: ProdutoAutocompleteProps) {
  const inputId = useId();
  const listboxId = useId();
  const containerRef = useRef<HTMLDivElement>(null);

  const [queryText, setQueryText] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const debouncedQuery = useDebouncedValue(queryText, 220);

  const searchQuery = useQuery({
    queryKey: ['produtos-autocomplete', debouncedQuery],
    queryFn: async () => {
      const params = new URLSearchParams({
        ativo: 'true',
        page: '1',
        pageSize: '12',
      });
      if (debouncedQuery.trim()) {
        params.set('q', debouncedQuery.trim());
      }
      return apiFetch<ProdutosListResponse>(`/api/produtos?${params.toString()}`);
    },
    enabled: isOpen && !value && !disabled,
    staleTime: 30_000,
  });

  const options = searchQuery.data?.items ?? [];

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  useEffect(() => {
    setHighlightedIndex(options.length > 0 ? 0 : -1);
  }, [options.length]);

  const handleSelectOption = (produto: Produto) => {
    onSelect(produto);
    setQueryText('');
    setIsOpen(false);
    onAfterSelect?.();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
      setIsOpen(true);
      return;
    }
    if (!isOpen) return;

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setHighlightedIndex((prev) =>
        options.length === 0 ? -1 : (prev + 1) % options.length,
      );
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setHighlightedIndex((prev) =>
        options.length === 0 ? -1 : (prev - 1 + options.length) % options.length,
      );
    } else if (
      event.key === 'Enter' &&
      highlightedIndex >= 0 &&
      options[highlightedIndex]
    ) {
      event.preventDefault();
      handleSelectOption(options[highlightedIndex]);
    } else if (event.key === 'Escape') {
      setIsOpen(false);
    }
  };

  if (value) {
    return (
      <div className="flex min-h-11 items-center justify-between gap-2 rounded-lg border border-amber-300 bg-amber-50/75 px-3 py-1.5 text-sm dark:border-amber-700/70 dark:bg-amber-950/40">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            {value.codigoErp ? (
              <span className="rounded bg-slate-900 px-1.5 py-0.5 font-mono text-[11px] font-bold text-white tabular-nums dark:bg-slate-700">
                {value.codigoErp}
              </span>
            ) : (
              <span className="rounded bg-orange-100 px-1.5 py-0.5 text-[11px] font-semibold text-orange-800 dark:bg-orange-950/70 dark:text-orange-300">
                Sem ERP
              </span>
            )}
            {value.marca && (
              <span className="rounded bg-white px-1.5 py-0.5 text-[11px] font-bold text-slate-700 ring-1 ring-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:ring-slate-700">
                {value.marca}
              </span>
            )}
            <span className="truncate font-semibold text-slate-900 dark:text-slate-100">
              {value.descricao}
            </span>
          </div>
          <p className="mt-0.5 truncate text-[11px] text-slate-600 dark:text-slate-300">
            {value.codigoFabricante ? `Fab.: ${value.codigoFabricante} • ` : ''}
            {value.aplicacao ? `${value.aplicacao} • ` : ''}
            Estoque ERP: <strong className="font-mono tabular-nums">{formatDecimalBr(value.estoqueErp, 2)}</strong> {value.unidade}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            onSelect(null);
            setTimeout(() => inputRef?.current?.focus(), 0);
          }}
          disabled={disabled}
          aria-label="Trocar peça selecionada"
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-slate-500 transition hover:bg-amber-200/70 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-amber-900/50 dark:hover:text-white"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    );
  }

  return (
    <div ref={containerRef} className="relative">
      <div className="relative">
        <Search
          className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500"
          aria-hidden="true"
        />
        <input
          ref={inputRef}
          id={inputId}
          type="text"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={isOpen}
          aria-controls={listboxId}
          disabled={disabled}
          value={queryText}
          onFocus={() => setIsOpen(true)}
          onChange={(event) => {
            setQueryText(event.target.value);
            if (!isOpen) setIsOpen(true);
          }}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className="min-h-11 w-full rounded-lg border border-slate-300 bg-white pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
        />
      </div>

      {isOpen && (
        <div
          id={listboxId}
          role="listbox"
          className="absolute z-30 mt-1 max-h-72 w-full overflow-y-auto rounded-lg border border-slate-200 bg-white py-1 shadow-xl dark:border-slate-700 dark:bg-slate-800"
        >
          {searchQuery.isLoading ? (
            <p className="px-3 py-2.5 text-xs text-slate-500 dark:text-slate-400">Buscando peças...</p>
          ) : options.length === 0 ? (
            <div className="flex items-center gap-2 px-3 py-3 text-xs text-slate-500 dark:text-slate-400">
              <Package className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
              <span>Nenhuma peça encontrada no catálogo.</span>
            </div>
          ) : (
            options.map((produto, index) => {
              const active = index === highlightedIndex;
              return (
                <button
                  key={produto.id}
                  type="button"
                  role="option"
                  aria-selected={active}
                  onMouseEnter={() => setHighlightedIndex(index)}
                  onClick={() => handleSelectOption(produto)}
                  className={`flex w-full flex-col gap-0.5 border-b border-slate-100 px-3 py-2 text-left text-sm last:border-b-0 transition dark:border-slate-700/70 ${
                    active
                      ? 'bg-amber-50 text-slate-900 dark:bg-amber-950/50 dark:text-slate-100'
                      : 'text-slate-800 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-700/60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-1.5">
                      {produto.codigoErp ? (
                        <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-bold text-slate-800 tabular-nums dark:bg-slate-700 dark:text-slate-100">
                          {produto.codigoErp}
                        </span>
                      ) : (
                        <span className="shrink-0 rounded bg-orange-100 px-1.5 py-0.5 text-[11px] font-semibold text-orange-800 dark:bg-orange-950/70 dark:text-orange-300">
                          Sem ERP
                        </span>
                      )}
                      {produto.marca && (
                        <span className="shrink-0 rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[11px] font-semibold text-slate-700 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200">
                          {produto.marca}
                        </span>
                      )}
                      <span className="truncate font-semibold text-slate-900 dark:text-slate-100">
                        {produto.descricao}
                      </span>
                    </div>
                    <span className="shrink-0 font-mono text-[11px] font-semibold text-slate-600 tabular-nums dark:text-slate-300">
                      Est.: {formatDecimalBr(produto.estoqueErp, 2)} {produto.unidade}
                    </span>
                  </div>
                  {(produto.codigoFabricante || produto.aplicacao) && (
                    <span className="truncate text-xs text-slate-500 dark:text-slate-400">
                      {produto.codigoFabricante ? `Fab.: ${produto.codigoFabricante}` : ''}
                      {produto.codigoFabricante && produto.aplicacao ? ' • ' : ''}
                      {produto.aplicacao ?? ''}
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
