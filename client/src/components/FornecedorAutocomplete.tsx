import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search, X } from 'lucide-react';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { apiFetch } from '@/lib/api';
import { formatDocumento } from '@/lib/formatters';
import type { Pessoa, PessoasListResponse } from '@/types/pessoas';

export interface SelectedFornecedor {
  id: string;
  razaoSocial: string;
  nomeFantasia: string | null;
  documento: string;
  tipo?: 'PJ' | 'PF';
}

interface FornecedorAutocompleteProps {
  value: SelectedFornecedor | null;
  onSelect: (fornecedor: SelectedFornecedor | null) => void;
  placeholder?: string;
  disabled?: boolean;
}

export function FornecedorAutocomplete({
  value,
  onSelect,
  placeholder = 'Buscar fornecedor (nome ou CNPJ)...',
  disabled = false,
}: FornecedorAutocompleteProps) {
  const inputId = useId();
  const listboxId = useId();
  const containerRef = useRef<HTMLDivElement>(null);

  const [queryText, setQueryText] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const debouncedQuery = useDebouncedValue(queryText, 250);

  const searchQuery = useQuery({
    queryKey: ['fornecedores-autocomplete', debouncedQuery],
    queryFn: async () => {
      const params = new URLSearchParams({
        papel: 'FORNECEDOR',
        ativo: 'true',
        page: '1',
        pageSize: '10',
      });
      if (debouncedQuery.trim()) {
        params.set('q', debouncedQuery.trim());
      }
      return apiFetch<PessoasListResponse>(`/api/pessoas?${params.toString()}`);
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

  const handleSelectOption = (pessoa: Pessoa) => {
    onSelect({
      id: pessoa.id,
      razaoSocial: pessoa.razaoSocial,
      nomeFantasia: pessoa.nomeFantasia,
      documento: pessoa.documento,
      tipo: pessoa.tipo,
    });
    setQueryText('');
    setIsOpen(false);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
      setIsOpen(true);
      return;
    }
    if (!isOpen) return;

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setHighlightedIndex((prev) => (options.length === 0 ? -1 : (prev + 1) % options.length));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setHighlightedIndex((prev) =>
        options.length === 0 ? -1 : (prev - 1 + options.length) % options.length,
      );
    } else if (event.key === 'Enter' && highlightedIndex >= 0 && options[highlightedIndex]) {
      event.preventDefault();
      handleSelectOption(options[highlightedIndex]);
    } else if (event.key === 'Escape') {
      setIsOpen(false);
    }
  };

  if (value) {
    return (
      <div className="flex min-h-10 items-center justify-between gap-2 rounded-lg border border-amber-300 bg-amber-50/70 px-3 py-1.5 text-sm dark:border-amber-700/70 dark:bg-amber-950/40">
        <div className="min-w-0">
          <p className="truncate font-semibold text-slate-900 dark:text-slate-100">
            {value.nomeFantasia || value.razaoSocial}
          </p>
          <p className="truncate text-[11px] text-slate-600 tabular-nums dark:text-slate-300">
            {formatDocumento(value.documento, value.tipo)}
            {value.nomeFantasia ? ` — ${value.razaoSocial}` : ''}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onSelect(null)}
          disabled={disabled}
          aria-label="Limpar fornecedor selecionado"
          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-slate-500 transition hover:bg-amber-200/60 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-amber-900/50 dark:hover:text-white"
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
          className="min-h-10 w-full rounded-lg border border-slate-300 bg-white pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
        />
      </div>

      {isOpen && (
        <div
          id={listboxId}
          role="listbox"
          className="absolute z-30 mt-1 max-h-60 w-full overflow-y-auto rounded-lg border border-slate-200 bg-white py-1 shadow-lg dark:border-slate-700 dark:bg-slate-800"
        >
          {searchQuery.isLoading ? (
            <p className="px-3 py-2 text-xs text-slate-500 dark:text-slate-400">Buscando fornecedores...</p>
          ) : options.length === 0 ? (
            <p className="px-3 py-2 text-xs text-slate-500 dark:text-slate-400">
              Nenhum fornecedor ativo encontrado.
            </p>
          ) : (
            options.map((pessoa, index) => {
              const active = index === highlightedIndex;
              return (
                <button
                  key={pessoa.id}
                  type="button"
                  role="option"
                  aria-selected={active}
                  onMouseEnter={() => setHighlightedIndex(index)}
                  onClick={() => handleSelectOption(pessoa)}
                  className={`flex w-full flex-col px-3 py-2 text-left text-sm transition ${
                    active
                      ? 'bg-amber-50 text-slate-900 dark:bg-amber-950/50 dark:text-slate-100'
                      : 'text-slate-800 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-700/60'
                  }`}
                >
                  <span className="truncate font-semibold">
                    {pessoa.nomeFantasia || pessoa.razaoSocial}
                  </span>
                  <span className="truncate text-xs text-slate-500 tabular-nums dark:text-slate-400">
                    {formatDocumento(pessoa.documento, pessoa.tipo)} • {pessoa.razaoSocial}
                  </span>
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
