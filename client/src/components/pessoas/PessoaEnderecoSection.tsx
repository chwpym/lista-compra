import { ChevronRight, Loader2, MapPin, Search } from 'lucide-react';
import { maskCepInput } from '@/lib/formatters';

export interface PessoaEnderecoDraft {
  cep: string;
  logradouro: string;
  numero: string;
  complemento: string;
  bairro: string;
  cidade: string;
  uf: string;
}

interface PessoaEnderecoSectionProps {
  formId: string;
  isOpen: boolean;
  onToggleOpen: (open: boolean) => void;
  endereco: PessoaEnderecoDraft;
  onChange: (patch: Partial<PessoaEnderecoDraft>) => void;
  isSearchingCep: boolean;
  cepError: string | null;
  cepSuccess: string | null;
  onBuscarCep: () => void;
}

export function PessoaEnderecoSection({
  formId,
  isOpen,
  onToggleOpen,
  endereco,
  onChange,
  isSearchingCep,
  cepError,
  cepSuccess,
  onBuscarCep,
}: PessoaEnderecoSectionProps) {
  const inputClass =
    'min-h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100';

  return (
    <details
      open={isOpen}
      onToggle={(event) => onToggleOpen(event.currentTarget.open)}
      className="group rounded-xl border border-slate-200 bg-slate-50/70 dark:border-slate-700 dark:bg-slate-800/40"
    >
      <summary className="flex cursor-pointer list-none items-center gap-2 px-3.5 py-2.5 text-sm font-semibold text-slate-800 select-none hover:bg-slate-100/80 dark:text-slate-200 dark:hover:bg-slate-800 [&::-webkit-details-marker]:hidden">
        <ChevronRight
          className="h-4 w-4 shrink-0 text-slate-500 transition-transform duration-150 group-open:rotate-90 dark:text-slate-400"
          aria-hidden="true"
        />
        <MapPin className="h-4 w-4 shrink-0 text-brand-600 dark:text-brand-400" aria-hidden="true" />
        <span>Endereço (opcional)</span>
        {endereco.cidade && endereco.uf && (
          <span className="ml-auto text-xs font-normal text-slate-500 dark:text-slate-400">
            {endereco.cidade} / {endereco.uf}
          </span>
        )}
      </summary>

      <div className="space-y-3 border-t border-slate-200 px-3.5 py-3 dark:border-slate-700">
        <div className="grid gap-3 sm:grid-cols-[14rem_1fr]">
          <div>
            <label
              htmlFor={`${formId}-cep`}
              className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              CEP
            </label>
            <div className="flex gap-1.5">
              <input
                id={`${formId}-cep`}
                type="text"
                inputMode="numeric"
                value={endereco.cep}
                onChange={(e) => onChange({ cep: maskCepInput(e.target.value) })}
                placeholder="00000-000"
                className="min-h-10 min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 font-mono text-sm text-slate-900 tabular-nums dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
              <button
                type="button"
                disabled={isSearchingCep}
                onClick={onBuscarCep}
                title="Buscar endereço pelo CEP"
                className="inline-flex min-h-10 shrink-0 items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-55 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                {isSearchingCep ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Search className="h-3.5 w-3.5 text-brand-600 dark:text-brand-400" aria-hidden="true" />
                )}
                <span>Buscar</span>
              </button>
            </div>
          </div>

          <div>
            <label
              htmlFor={`${formId}-logradouro`}
              className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Logradouro
            </label>
            <input
              id={`${formId}-logradouro`}
              type="text"
              value={endereco.logradouro}
              onChange={(e) => onChange({ logradouro: e.target.value })}
              placeholder="Rua, Avenida..."
              className={inputClass}
            />
          </div>
        </div>

        {cepError && (
          <p role="alert" className="text-xs font-medium text-red-600 dark:text-red-400">
            {cepError}
          </p>
        )}
        {cepSuccess && (
          <p role="status" className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
            {cepSuccess}
          </p>
        )}

        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label
              htmlFor={`${formId}-numero`}
              className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Número
            </label>
            <input
              id={`${formId}-numero`}
              type="text"
              value={endereco.numero}
              onChange={(e) => onChange({ numero: e.target.value })}
              placeholder="S/N"
              className={inputClass}
            />
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor={`${formId}-complemento`}
              className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Complemento
            </label>
            <input
              id={`${formId}-complemento`}
              type="text"
              value={endereco.complemento}
              onChange={(e) => onChange({ complemento: e.target.value })}
              placeholder="Sala, Galpão..."
              className={inputClass}
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-[1fr_1fr_5.5rem]">
          <div>
            <label
              htmlFor={`${formId}-bairro`}
              className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Bairro
            </label>
            <input
              id={`${formId}-bairro`}
              type="text"
              value={endereco.bairro}
              onChange={(e) => onChange({ bairro: e.target.value })}
              className={inputClass}
            />
          </div>

          <div>
            <label
              htmlFor={`${formId}-cidade`}
              className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Cidade
            </label>
            <input
              id={`${formId}-cidade`}
              type="text"
              value={endereco.cidade}
              onChange={(e) => onChange({ cidade: e.target.value })}
              className={inputClass}
            />
          </div>

          <div>
            <label
              htmlFor={`${formId}-uf`}
              className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              UF
            </label>
            <input
              id={`${formId}-uf`}
              type="text"
              maxLength={2}
              value={endereco.uf}
              onChange={(e) => onChange({ uf: e.target.value.toUpperCase() })}
              placeholder="SP"
              className="min-h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-center font-mono text-sm uppercase text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>
        </div>
      </div>
    </details>
  );
}
