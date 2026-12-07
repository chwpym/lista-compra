import type { PapelPessoa } from '@/types/pessoas';

export const PAPEL_BADGE: Record<PapelPessoa, { label: string; className: string }> = {
  FORNECEDOR: {
    label: 'Fornecedor',
    className:
      'border-brand-200 bg-brand-50 text-brand-700 dark:border-brand-500/30 dark:bg-brand-500/15 dark:text-brand-300',
  },
  CLIENTE: {
    label: 'Cliente',
    className:
      'border-sky-200 bg-sky-100 text-sky-900 dark:border-sky-800 dark:bg-sky-950/70 dark:text-sky-300',
  },
  AMBOS: {
    label: 'Ambos',
    className:
      'border-indigo-200 bg-indigo-100 text-indigo-900 dark:border-indigo-800 dark:bg-indigo-950/70 dark:text-indigo-300',
  },
};
