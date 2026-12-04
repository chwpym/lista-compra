import type { FormEvent } from 'react';
import { formatCurrencyBr, formatDecimalBr } from '@/lib/formatters';
import type { ProdutoDetalhe } from '@/types/produtos';

interface ProdutoDadosFormProps {
  formId: string;
  isEditing: boolean;
  codigoErp: string;
  onCodigoErpChange: (value: string) => void;
  codigoFabricante: string;
  onCodigoFabricanteChange: (value: string) => void;
  ean: string;
  onEanChange: (value: string) => void;
  marca: string;
  onMarcaChange: (value: string) => void;
  descricao: string;
  onDescricaoChange: (value: string) => void;
  aplicacao: string;
  onAplicacaoChange: (value: string) => void;
  unidade: string;
  onUnidadeChange: (value: string) => void;
  estoqueMinimo: string;
  onEstoqueMinimoChange: (value: string) => void;
  submitError: string | null;
  produtoDetalhe: ProdutoDetalhe | null;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}

export function ProdutoDadosForm({
  formId,
  isEditing,
  codigoErp,
  onCodigoErpChange,
  codigoFabricante,
  onCodigoFabricanteChange,
  ean,
  onEanChange,
  marca,
  onMarcaChange,
  descricao,
  onDescricaoChange,
  aplicacao,
  onAplicacaoChange,
  unidade,
  onUnidadeChange,
  estoqueMinimo,
  onEstoqueMinimoChange,
  submitError,
  produtoDetalhe,
  onSubmit,
}: ProdutoDadosFormProps) {
  return (
    <form id={formId} onSubmit={onSubmit} className="space-y-4">
      {submitError && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-700 dark:border-red-900/70 dark:bg-red-950/60 dark:text-red-300"
        >
          {submitError}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label
            htmlFor={`${formId}-codigo-erp`}
            className="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-300"
          >
            Código ERP
          </label>
          <input
            id={`${formId}-codigo-erp`}
            type="text"
            value={codigoErp}
            onChange={(event) => onCodigoErpChange(event.target.value)}
            placeholder="Opcional (peça avulsa)"
            className="min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 font-mono text-sm text-slate-900 tabular-nums dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>

        <div>
          <label
            htmlFor={`${formId}-codigo-fab`}
            className="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-300"
          >
            Código Fabricante
          </label>
          <input
            id={`${formId}-codigo-fab`}
            type="text"
            value={codigoFabricante}
            onChange={(event) => onCodigoFabricanteChange(event.target.value)}
            placeholder="Ex.: W712/95"
            className="min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 font-mono text-sm text-slate-900 tabular-nums dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>

        <div>
          <label
            htmlFor={`${formId}-ean`}
            className="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-300"
          >
            EAN / GTIN
          </label>
          <input
            id={`${formId}-ean`}
            type="text"
            inputMode="numeric"
            value={ean}
            onChange={(event) => onEanChange(event.target.value)}
            placeholder="Código de barras"
            className="min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 font-mono text-sm text-slate-900 tabular-nums dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-[12rem_1fr_7rem]">
        <div>
          <label
            htmlFor={`${formId}-marca`}
            className="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-300"
          >
            Marca
          </label>
          <input
            id={`${formId}-marca`}
            type="text"
            value={marca}
            onChange={(event) => onMarcaChange(event.target.value)}
            placeholder="Ex.: MANN, BOSCH"
            className="min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>

        <div>
          <label
            htmlFor={`${formId}-descricao`}
            className="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-300"
          >
            Descrição{' '}
            <span aria-hidden="true" className="text-red-600 dark:text-red-400">
              *
            </span>
          </label>
          <input
            id={`${formId}-descricao`}
            type="text"
            required
            autoFocus={!isEditing}
            value={descricao}
            onChange={(event) => onDescricaoChange(event.target.value)}
            placeholder="Ex.: FILTRO OLEO MOTOR"
            className="min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>

        <div>
          <label
            htmlFor={`${formId}-unidade`}
            className="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-300"
          >
            UN
          </label>
          <input
            id={`${formId}-unidade`}
            type="text"
            maxLength={10}
            value={unidade}
            onChange={(event) => onUnidadeChange(event.target.value.toUpperCase())}
            placeholder="UN"
            className="min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-center font-mono text-sm uppercase text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-[1fr_11rem]">
        <div>
          <label
            htmlFor={`${formId}-aplicacao`}
            className="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-300"
          >
            Aplicação (Veículo / Montadora)
          </label>
          <input
            id={`${formId}-aplicacao`}
            type="text"
            value={aplicacao}
            onChange={(event) => onAplicacaoChange(event.target.value)}
            placeholder="Ex.: GOL / FOX / POLO 1.0 1.6 EA111"
            className="min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>

        <div>
          <label
            htmlFor={`${formId}-estoque-minimo`}
            className="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-300"
          >
            Estoque Mínimo
          </label>
          <input
            id={`${formId}-estoque-minimo`}
            type="number"
            min="0"
            step="any"
            value={estoqueMinimo}
            onChange={(event) => onEstoqueMinimoChange(event.target.value)}
            placeholder="Vazio = desativado"
            className="min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 font-mono text-sm text-slate-900 tabular-nums placeholder:font-sans placeholder:text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
          />
        </div>
      </div>

      {isEditing &&
        produtoDetalhe &&
        (produtoDetalhe.estoqueErp !== null ||
          produtoDetalhe.precoVendaErp !== null ||
          produtoDetalhe.custoMedioErp !== null) && (
          <section
            aria-label="Dados de referência importados do ERP"
            className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-700 dark:bg-slate-800/60"
          >
            <p className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-600 dark:text-slate-300">
              Referência ERP (somente leitura)
            </p>
            <div className="grid gap-3 tabular-nums sm:grid-cols-3">
              <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900">
                <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Estoque ERP
                </span>
                <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {formatDecimalBr(produtoDetalhe.estoqueErp, 3)} {produtoDetalhe.unidade}
                </span>
              </div>
              <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900">
                <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Preço Venda ERP
                </span>
                <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {formatCurrencyBr(produtoDetalhe.precoVendaErp)}
                </span>
              </div>
              <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900">
                <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Custo Médio ERP
                </span>
                <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {formatCurrencyBr(produtoDetalhe.custoMedioErp)}
                </span>
              </div>
            </div>
          </section>
        )}
    </form>
  );
}
