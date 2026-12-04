import { maskTelefoneInput } from '@/lib/formatters';
import type { PapelPessoa, TipoPessoa } from '@/types/pessoas';

const PAPEL_OPTIONS: Array<{ value: PapelPessoa; label: string }> = [
  { value: 'FORNECEDOR', label: 'Fornecedor' },
  { value: 'CLIENTE', label: 'Cliente' },
  { value: 'AMBOS', label: 'Ambos' },
];

interface PessoaFormFieldsProps {
  formId: string;
  tipo: TipoPessoa;
  onTipoChange: (next: TipoPessoa) => void;
  papel: PapelPessoa;
  onPapelChange: (next: PapelPessoa) => void;
  documento: string;
  onDocumentoChange: (rawValue: string) => void;
  onDocumentoBlur: () => void;
  docError: string | null;
  telefone: string;
  onTelefoneChange: (maskedValue: string) => void;
  razaoSocial: string;
  onRazaoSocialChange: (value: string) => void;
  nomeFantasia: string;
  onNomeFantasiaChange: (value: string) => void;
  email: string;
  onEmailChange: (value: string) => void;
  submitError: string | null;
}

export function PessoaFormFields({
  formId,
  tipo,
  onTipoChange,
  papel,
  onPapelChange,
  documento,
  onDocumentoChange,
  onDocumentoBlur,
  docError,
  telefone,
  onTelefoneChange,
  razaoSocial,
  onRazaoSocialChange,
  nomeFantasia,
  onNomeFantasiaChange,
  email,
  onEmailChange,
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

      <div className="grid gap-4 sm:grid-cols-2">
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
                className={`min-h-10 rounded-lg border px-3 text-sm font-semibold transition ${
                  tipo === option
                    ? 'border-amber-500 bg-amber-50 text-amber-900 dark:border-amber-600 dark:bg-amber-950/60 dark:text-amber-300'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {option === 'PJ' ? 'Pessoa Jurídica (CNPJ)' : 'Pessoa Física (CPF)'}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label
            htmlFor={`${formId}-papel`}
            className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-400"
          >
            Papel no Sistema
          </label>
          <select
            id={`${formId}-papel`}
            value={papel}
            onChange={(event) => onPapelChange(event.target.value as PapelPessoa)}
            className="min-h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm font-medium text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            {PAPEL_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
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
            className={`min-h-11 w-full rounded-lg border bg-white px-3 font-mono text-sm text-slate-900 tabular-nums dark:bg-slate-800 dark:text-slate-100 ${
              docError
                ? 'border-red-400 dark:border-red-700'
                : 'border-slate-300 dark:border-slate-700'
            }`}
          />
          {docError && (
            <p className="mt-1 text-xs font-medium text-red-600 dark:text-red-400">
              {docError}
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
            tipo === 'PJ'
              ? 'Ex.: DISTRIBUIDORA PAULISTA AUTO PECAS LTDA'
              : 'Ex.: João da Silva'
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
    </>
  );
}
