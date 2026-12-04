import { useEffect, useState, type FormEvent } from 'react';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';
import type { PaginationMeta } from '@/types/pessoas';

interface PaginationProps {
  pagination: PaginationMeta;
  onPageChange: (nextPage: number) => void;
  isLoading?: boolean;
}

export function Pagination({ pagination, onPageChange, isLoading }: PaginationProps) {
  const { page, pageSize, total, totalPages } = pagination;
  const start = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, total);

  const [pageInput, setPageInput] = useState(String(page));

  useEffect(() => {
    setPageInput(String(page));
  }, [page]);

  const commitPageInput = () => {
    const parsed = Number.parseInt(pageInput.trim(), 10);
    if (!Number.isFinite(parsed) || parsed < 1 || parsed > totalPages) {
      setPageInput(String(page));
      return;
    }
    if (parsed !== page) {
      onPageChange(parsed);
    }
  };

  const handlePageSubmit = (event: FormEvent) => {
    event.preventDefault();
    commitPageInput();
  };

  const navBtnClass =
    'inline-flex min-h-9 items-center justify-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700';

  return (
    <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-200 bg-white px-4 py-3 text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 sm:flex-row">
      <p className="tabular-nums">
        Exibindo <span className="font-semibold text-slate-900 dark:text-slate-100">{start}</span>–
        <span className="font-semibold text-slate-900 dark:text-slate-100">{end}</span> de{' '}
        <span className="font-semibold text-slate-900 dark:text-slate-100">{total}</span> registro
        {total === 1 ? '' : 's'}
      </p>

      <div className="flex flex-wrap items-center justify-center gap-1.5">
        <button
          type="button"
          onClick={() => onPageChange(1)}
          disabled={isLoading || page <= 1}
          aria-label="Primeira página"
          title="Primeira página"
          className={navBtnClass}
        >
          <ChevronsLeft className="h-4 w-4" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={isLoading || page <= 1}
          aria-label="Página anterior"
          className={navBtnClass}
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          <span>Ant</span>
        </button>

        <form onSubmit={handlePageSubmit} className="inline-flex items-center gap-1.5 px-1">
          <label
            htmlFor="pagination-page-input"
            className="text-xs font-semibold text-slate-600 dark:text-slate-300"
          >
            Pág
          </label>
          <input
            id="pagination-page-input"
            type="number"
            min={1}
            max={totalPages}
            disabled={isLoading || totalPages <= 1}
            value={pageInput}
            onChange={(e) => setPageInput(e.target.value)}
            onBlur={commitPageInput}
            aria-label="Número da página"
            className="min-h-9 w-14 rounded-lg border border-slate-300 bg-white px-2 text-center text-xs font-bold text-slate-900 tabular-nums dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
          <span className="text-xs font-semibold text-slate-600 tabular-nums dark:text-slate-300">
            de {totalPages}
          </span>
        </form>

        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={isLoading || page >= totalPages}
          aria-label="Próxima página"
          className={navBtnClass}
        >
          <span>Próx</span>
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => onPageChange(totalPages)}
          disabled={isLoading || page >= totalPages}
          aria-label="Última página"
          title="Última página"
          className={navBtnClass}
        >
          <ChevronsRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
