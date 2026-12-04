import type { StatusXmlImportacao } from '@/types/xml';

export function XmlStatusBadge({ status }: { status: StatusXmlImportacao }) {
  if (status === 'CONFERIDO') {
    return (
      <span className="inline-flex items-center rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-900 dark:bg-emerald-950/70 dark:text-emerald-300">
        Conferido
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-900 dark:bg-amber-950/70 dark:text-amber-300">
      Pendente Conferência
    </span>
  );
}
