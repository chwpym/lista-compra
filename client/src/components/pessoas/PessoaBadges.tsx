import type { PapelPessoa } from '@/types/pessoas';

export const PAPEL_BADGE: Record<PapelPessoa, { label: string; className: string }> = {
  FORNECEDOR: {
    label: 'Fornecedor',
    className:
      'border-amber-200 bg-amber-100 text-amber-900 dark:border-amber-800 dark:bg-amber-950/70 dark:text-amber-300',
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
