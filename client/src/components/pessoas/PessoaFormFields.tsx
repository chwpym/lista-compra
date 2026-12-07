import { Loader2, Search } from 'lucide-react';
import {
  PessoaEnderecoSection,
  type PessoaEnderecoDraft,
} from '@/components/pessoas/PessoaEnderecoSection';
import { maskTelefoneInput } from '@/lib/formatters';
import type { PapelPessoa, TipoPessoa } from '@/types/pessoas';

const PAPEL_OPTIONS: Array<{ value: PapelPessoa; label: string }> = [
  { value: 'FORNECEDOR', label: 'Fornecedor' },
  { value: 'CLIENTE', label: 'Cliente' },
  { value: 'AMBOS', label: 'Ambos' },
];

interface PessoaFormFieldsProps {
  formId: string;
  codigoErp: string;
  onCodigoErpChange: (value: string) => void;
  tipo: TipoPessoa;
  onTipoChange: (next: TipoPessoa) => void;
  papel: PapelPessoa;
  onPapelChange: (next: PapelPessoa) => void;
  documento: string;
  onDocumentoChange: (rawValue: string) => void;
  onDocumentoBlur: () => void;
  docError: string | null;
  isConsultingCnpj: boolean;
  cnpjLookupError: string | null;
  cnpjLookupSuccess: string | null;
  onConsultarCnpj: () => void;
  telefone: string;
  onTelefoneChange: (maskedValue: string) => void;
  razaoSocial: string;
  onRazaoSocialChange: (value: string) => void;
  nomeFantasia: string;
  onNomeFantasiaChange: (value: string) => void;
  email: string;
  onEmailChange: (value: string) => void;
  endereco: PessoaEnderecoDraft;
  onEnderecoChange: (patch: Partial<PessoaEnderecoDraft>) => void;
  enderecoOpen: boolean;
  onEnderecoOpenChange: (open: boolean) => void;
  isSearchingCep: boolean;
  cepError: string | null;
  cepSuccess: string | null;
  onBuscarCep: () => void;
  submitError: string | null;
}

export function PessoaFormFields({
  formId,
  codigoErp,
  onCodigoErpChange,
  tipo,
  onTipoChange,
  papel,
  onPapelChange,
  documento,
  onDocumentoChange,
  onDocumentoBlur,
  docError,
  isConsultingCnpj,
  cnpjLookupError,
  cnpjLookupSuccess,
  onConsultarCnpj,
  telefone,
  onTelefoneChange,
  razaoSocial,
  onRazaoSocialChange,
  nomeFantasia,
  onNomeFantasiaChange,
  email,
  onEmailChange,
  endereco,
  onEnderecoChange,
  enderecoOpen,
  onEnderecoOpenChange,
  isSearchingCep,
  cepError,
  cepSuccess,
  onBuscarCep,
  submitError,
}: PessoaFormFieldsProps) {
  return (
    <>
      {submitError && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-700 dark:border-red-900/70 dark:bg-red-950/60 dark:text-red-300"
        >
          {submitError}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-[1fr_9rem_11rem]">
        <div>
          <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-400">
            Tipo de Pessoa
          </span>
          <div className="grid grid-cols-2 gap-2">
            {(['PJ', 'PF'] as const).map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => onTipoChange(option)}
                aria-pressed={tipo === option}
                className={`min-h-10 rounded-lg border px-2.5 text-xs font-semibold transition ${
                  tipo === option
                    ? 'border-brand-500 bg-brand-50 text-brand-700 dark:border-brand-400 dark:bg-brand-500/15 dark:text-brand-300'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {option === 'PJ' ? 'PJ (CNPJ)' : 'PF (CPF)'}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label
            htmlFor={`${formId}-papel`}
            className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-400"
          >
            Papel
          </label>
          <select
            id={`${formId}-papel`}
            value={papel}
            onChange={(event) => onPapelChange(event.target.value as PapelPessoa)}
            className="min-h-10 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-sm font-medium text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            {PAPEL_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor={`${formId}-codigo-erp`}
            className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-400"
          >
            Código ERP
          </label>
          <input
            id={`${formId}-codigo-erp`}
            type="text"
            value={codigoErp}
            onChange={(event) => onCodigoErpChange(event.target.value)}
            placeholder="Opcional"
            className="min-h-10 w-full rounded-lg border border-slate-300 bg-white px-3 font-mono text-sm text-slate-900 tabular-nums dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-[1.3fr_1fr]">
        <div>
          <label
            htmlFor={`${formId}-documento`}
            className="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-300"
          >
            {tipo === 'PJ' ? 'CNPJ' : 'CPF'}{' '}
            <span aria-hidden="true" className="text-red-600 dark:text-red-400">
              *
            </span>
          </label>
          <div className="flex gap-2">
            <input
              id={`${formId}-documento`}
              type="text"
              inputMode="numeric"
              value={documento}
              autoFocus
              onChange={(event) => onDocumentoChange(event.target.value)}
              onBlur={onDocumentoBlur}
              placeholder={tipo === 'PJ' ? '00.000.000/0000-00' : '000.000.000-00'}
              aria-invalid={Boolean(docError)}
              className={`min-h-11 min-w-0 flex-1 rounded-lg border bg-white px-3 font-mono text-sm text-slate-900 tabular-nums dark:bg-slate-800 dark:text-slate-100 ${
                docError
                  ? 'border-red-400 dark:border-red-700'
                  : 'border-slate-300 dark:border-slate-700'
              }`}
            />
            {tipo === 'PJ' && (
              <button
                type="button"
                disabled={isConsultingCnpj}
                onClick={onConsultarCnpj}
                className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-lg border border-brand-200 bg-brand-50 px-3 text-xs font-semibold text-brand-700 transition hover:bg-brand-100 disabled:opacity-55 dark:border-brand-500/30 dark:bg-brand-500/15 dark:text-brand-300 dark:hover:bg-brand-500/25"
              >
                {isConsultingCnpj ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Search className="h-4 w-4" aria-hidden="true" />
                )}
                <span>Consultar CNPJ</span>
              </button>
            )}
          </div>
          {docError && (
            <p className="mt-1 text-xs font-medium text-red-600 dark:text-red-400">{docError}</p>
          )}
          {cnpjLookupError && (
            <p role="alert" className="mt-1 text-xs font-medium text-red-600 dark:text-red-400">
              {cnpjLookupError}
            </p>
          )}
          {cnpjLookupSuccess && (
            <p role="status" className="mt-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
              {cnpjLookupSuccess}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor={`${formId}-telefone`}
            className="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-300"
          >
            Telefone / WhatsApp
          </label>
          <input
            id={`${formId}-telefone`}
            type="tel"
            inputMode="tel"
            value={telefone}
            onChange={(event) => onTelefoneChange(maskTelefoneInput(event.target.value))}
            placeholder="(00) 00000-0000"
            className="min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 tabular-nums dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>
      </div>

      <div>
        <label
          htmlFor={`${formId}-razao`}
          className="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-300"
        >
          {tipo === 'PJ' ? 'Razão Social' : 'Nome Completo'}{' '}
          <span aria-hidden="true" className="text-red-600 dark:text-red-400">
            *
          </span>
        </label>
        <input
          id={`${formId}-razao`}
          type="text"
          required
          value={razaoSocial}
          onChange={(event) => onRazaoSocialChange(event.target.value)}
          placeholder={
            tipo === 'PJ' ? 'Ex.: DISTRIBUIDORA AUTO PECAS LTDA' : 'Ex.: João da Silva'
          }
          className="min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor={`${formId}-fantasia`}
            className="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-300"
          >
            {tipo === 'PJ' ? 'Nome Fantasia' : 'Apelido / Referência'}
          </label>
          <input
            id={`${formId}-fantasia`}
            type="text"
            value={nomeFantasia}
            onChange={(event) => onNomeFantasiaChange(event.target.value)}
            placeholder="Opcional"
            className="min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>

        <div>
          <label
            htmlFor={`${formId}-email`}
            className="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-300"
          >
            E-mail Comercial
          </label>
          <input
            id={`${formId}-email`}
            type="email"
            value={email}
            onChange={(event) => onEmailChange(event.target.value)}
            placeholder="compras@fornecedor.com.br"
            className="min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>
      </div>

      <PessoaEnderecoSection
        formId={formId}
        isOpen={enderecoOpen}
        onToggleOpen={onEnderecoOpenChange}
        endereco={endereco}
        onChange={onEnderecoChange}
        isSearchingCep={isSearchingCep}
        cepError={cepError}
        cepSuccess={cepSuccess}
        onBuscarCep={onBuscarCep}
      />
    </>
  );
}
