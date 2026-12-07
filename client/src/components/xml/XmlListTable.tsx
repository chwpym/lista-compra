import { Link } from 'react-router-dom';
import { ClipboardCheck, Eye, Trash2 } from 'lucide-react';
import { XmlStatusBadge } from '@/components/xml/XmlStatusBadge';
import { formatCurrencyBr, formatDateBr, formatDocumento } from '@/lib/formatters';
import type { XmlListItem } from '@/types/xml';

interface XmlListTableProps {
  items: XmlListItem[];
  deletingId: string | null;
  onDelete: (item: XmlListItem) => void;
}

export function XmlListTable({ items, deletingId, onDelete }: XmlListTableProps) {
  return (
    <>
      <div
        tabIndex={0}
        role="region"
        aria-label="Tabela de notas fiscais importadas"
        className="hidden overflow-x-auto md:block"
      >
        <table className="w-full border-collapse text-left text-sm">
          <thead className="sticky top-0 border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600 dark:border-slate-800 dark:bg-slate-800/80 dark:text-slate-300">
            <tr>
              <th className="px-4 py-3">Fornecedor</th>
              <th className="px-4 py-3">Emissão</th>
              <th className="px-4 py-3">Nº NF-e / Série</th>
              <th className="px-4 py-3 text-right">Total</th>
              <th className="px-4 py-3">Pedido</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {items.map((xml) => {
              const fornecedorLabel =
                xml.fornecedor.nomeFantasia || xml.fornecedor.razaoSocial;
              const pendente = xml.status === 'PENDENTE_CONFERENCIA';

              return (
                <tr
                  key={xml.id}
                  className="transition hover:bg-slate-50/80 dark:hover:bg-slate-800/50"
                >
                  <td className="px-4 py-3">
                    <p className="font-semibold text-slate-900 dark:text-slate-100">
                      {fornecedorLabel}
                    </p>
                    <p className="font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
                      {formatDocumento(xml.fornecedor.documento, xml.fornecedor.tipo)}
                    </p>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-700 tabular-nums dark:text-slate-300">
                    {formatDateBr(xml.dataEmissao)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">
                    <Link
                      to={`/xml/${xml.id}`}
                      className="font-mono text-xs font-bold text-slate-900 underline-offset-2 hover:text-brand-700 hover:underline tabular-nums dark:text-slate-100 dark:hover:text-brand-400"
                    >
                      NF {xml.numeroNf} / {xml.serie}
                    </Link>
                    <p className="text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                      {xml.resumoVinculos.vinculados}/{xml.totalItens} itens vinculados
                    </p>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right font-mono text-xs font-bold text-slate-900 tabular-nums dark:text-slate-100">
                    {formatCurrencyBr(xml.valorTotal)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">
                    {xml.pedido ? (
                      <Link
                        to={`/pedidos/${xml.pedido.id}`}
                        className="inline-flex items-center rounded-md bg-slate-900 px-2 py-0.5 font-mono text-xs font-bold text-white tabular-nums hover:bg-slate-700 dark:bg-slate-700 dark:hover:bg-slate-600"
                      >
                        #{xml.pedido.numero}
                      </Link>
                    ) : (
                      <span className="text-xs text-slate-400 dark:text-slate-500">
                        Avulsa
                      </span>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">
                    <XmlStatusBadge status={xml.status} />
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <Link
                        to={`/xml/${xml.id}`}
                        className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition ${
                          pendente
                            ? 'bg-brand-600 text-brand-fg hover:bg-brand-700 dark:hover:bg-brand-500'
                            : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                        }`}
                      >
                        {pendente ? (
                          <>
                            <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Conferir</span>
                          </>
                        ) : (
                          <>
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Visualizar</span>
                          </>
                        )}
                      </Link>
                      {pendente && (
                        <button
                          type="button"
                          disabled={deletingId === xml.id}
                          onClick={() => onDelete(xml)}
                          aria-label={`Excluir NF ${xml.numeroNf}`}
                          title="Excluir importação pendente"
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition hover:border-red-300 hover:bg-red-50 hover:text-red-700 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400 dark:hover:border-red-800 dark:hover:bg-red-950/60 dark:hover:text-red-300"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="divide-y divide-slate-200 dark:divide-slate-800 md:hidden">
        {items.map((xml) => {
          const fornecedorLabel =
            xml.fornecedor.nomeFantasia || xml.fornecedor.razaoSocial;
          const pendente = xml.status === 'PENDENTE_CONFERENCIA';
          return (
            <div key={xml.id} className="space-y-2.5 p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-slate-900 dark:text-slate-100">
                    {fornecedorLabel}
                  </p>
                  <p className="font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
                    NF {xml.numeroNf} / Série {xml.serie} · {formatDateBr(xml.dataEmissao)}
                  </p>
                </div>
                <XmlStatusBadge status={xml.status} />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-mono font-bold text-slate-900 tabular-nums dark:text-slate-100">
                  {formatCurrencyBr(xml.valorTotal)}
                </span>
                <span className="text-slate-500 tabular-nums dark:text-slate-400">
                  {xml.resumoVinculos.vinculados}/{xml.totalItens} vinculados
                  {xml.pedido ? ` · Pedido #${xml.pedido.numero}` : ''}
                </span>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <Link
                  to={`/xml/${xml.id}`}
                  className={`inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-bold transition ${
                    pendente
                      ? 'bg-brand-600 text-brand-fg hover:bg-brand-700 dark:hover:bg-brand-500'
                      : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {pendente ? (
                    <>
                      <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
                      <span>Conferir NF-e</span>
                    </>
                  ) : (
                    <>
                      <Eye className="h-4 w-4" aria-hidden="true" />
                      <span>Visualizar</span>
                    </>
                  )}
                </Link>
                {pendente && (
                  <button
                    type="button"
                    disabled={deletingId === xml.id}
                    onClick={() => onDelete(xml)}
                    aria-label={`Excluir NF ${xml.numeroNf}`}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition hover:border-red-300 hover:bg-red-50 hover:text-red-700 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400 dark:hover:border-red-800 dark:hover:bg-red-950/60 dark:hover:text-red-300"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
