import { useEffect, useId, useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ModalDialog } from '@/components/ModalDialog';
import { ApiError, apiFetch } from '@/lib/api';
import {
  isValidCnpj,
  isValidCpf,
  maskDocumentoInput,
  maskTelefoneInput,
  onlyDigits,
} from '@/lib/formatters';
import type { PapelPessoa, Pessoa, PessoaPayload, TipoPessoa } from '@/types/pessoas';

interface PessoaModalProps {
  isOpen: boolean;
  pessoa: Pessoa | null;
  onClose: () => void;
}

const PAPEL_OPTIONS: Array<{ value: PapelPessoa; label: string }> = [
  { value: 'FORNECEDOR', label: 'Fornecedor' },
  { value: 'CLIENTE', label: 'Cliente' },
  { value: 'AMBOS', label: 'Ambos' },
];

export function PessoaModal({ isOpen, pessoa, onClose }: PessoaModalProps) {
  const queryClient = useQueryClient();
  const formId = useId();

  const [tipo, setTipo] = useState<TipoPessoa>('PJ');
  const [papel, setPapel] = useState<PapelPessoa>('FORNECEDOR');
  const [documento, setDocumento] = useState('');
  const [razaoSocial, setRazaoSocial] = useState('');
  const [nomeFantasia, setNomeFantasia] = useState('');
  const [telefone, setTelefone] = useState('');
  const [email, setEmail] = useState('');
  const [documentoTouched, setDocumentoTouched] = useState(false);
  const [docError, setDocError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    if (pessoa) {
      setTipo(pessoa.tipo);
      setPapel(pessoa.papel);
      setDocumento(maskDocumentoInput(pessoa.documento, pessoa.tipo));
      setRazaoSocial(pessoa.razaoSocial);
      setNomeFantasia(pessoa.nomeFantasia ?? '');
      setTelefone(pessoa.telefone ? maskTelefoneInput(pessoa.telefone) : '');
      setEmail(pessoa.email ?? '');
    } else {
      setTipo('PJ');
      setPapel('FORNECEDOR');
      setDocumento('');
      setRazaoSocial('');
      setNomeFantasia('');
      setTelefone('');
      setEmail('');
    }
    setDocumentoTouched(false);
    setDocError(null);
    setSubmitError(null);
  }, [isOpen, pessoa]);

  const validateDocumento = (rawValue: string, currentTipo: TipoPessoa): string | null => {
    const digits = onlyDigits(rawValue);
    if (digits.length === 0) {
      return currentTipo === 'PJ' ? 'Informe o CNPJ.' : 'Informe o CPF.';
    }
    if (currentTipo === 'PJ' && !isValidCnpj(digits)) {
      return 'CNPJ inválido. Verifique os 14 dígitos.';
    }
    if (currentTipo === 'PF' && !isValidCpf(digits)) {
      return 'CPF inválido. Verifique os 11 dígitos.';
    }
    return null;
  };

  const mutation = useMutation({
    mutationFn: async (payload: PessoaPayload) => {
      if (pessoa) {
        return apiFetch<{ pessoa: Pessoa }>(`/api/pessoas/${pessoa.id}`, {
          method: 'PUT',
          body: payload,
        });
      }
      return apiFetch<{ pessoa: Pessoa }>('/api/pessoas', {
        method: 'POST',
        body: payload,
      });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['pessoas'] });
      onClose();
    },
    onError: (error) => {
      if (error instanceof ApiError) {
        if (error.details?.documento?.[0]) {
          setDocError(error.details.documento[0]);
        }
        setSubmitError(error.message);
      } else {
        setSubmitError('Erro ao salvar cadastro. Tente novamente.');
      }
    },
  });

  const handleTipoChange = (nextTipo: TipoPessoa) => {
    setTipo(nextTipo);
    const remasked = maskDocumentoInput(documento, nextTipo);
    setDocumento(remasked);
    if (documentoTouched) {
      setDocError(validateDocumento(remasked, nextTipo));
    } else {
      setDocError(null);
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitError(null);
    setDocumentoTouched(true);

    const documentValidationError = validateDocumento(documento, tipo);
    setDocError(documentValidationError);
    if (documentValidationError) return;

    if (razaoSocial.trim().length < 2) {
      setSubmitError('Informe a Razão Social ou Nome completo.');
      return;
    }

    mutation.mutate({
      tipo,
      papel,
      documento: onlyDigits(documento),
      razaoSocial: razaoSocial.trim(),
      nomeFantasia: nomeFantasia.trim() || null,
      telefone: telefone.trim() || null,
      email: email.trim() || null,
    });
  };

  const isEditing = Boolean(pessoa);

  return (
    <ModalDialog
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? 'Editar Cadastro' : 'Novo Cadastro'}
      subtitle="Fornecedor PJ/PF ou cliente para controle de compras."
      size="lg"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="min-h-10 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
          >
            Cancelar
          </button>
          <button
            type="submit"
            form={formId}
            disabled={mutation.isPending}
            className="min-h-10 rounded-lg bg-amber-500 px-5 text-sm font-semibold text-slate-950 shadow-xs transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {mutation.isPending ? 'Salvando...' : isEditing ? 'Salvar Alterações' : 'Cadastrar'}
          </button>
        </>
      }
    >
      <form id={formId} onSubmit={handleSubmit} className="space-y-4" noValidate>
        {submitError && (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-700"
          >
            {submitError}
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
              Tipo de Pessoa
            </span>
            <div className="grid grid-cols-2 gap-2">
              {(['PJ', 'PF'] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => handleTipoChange(option)}
                  aria-pressed={tipo === option}
                  className={`min-h-10 rounded-lg border px-3 text-sm font-semibold transition ${
                    tipo === option
                      ? 'border-amber-500 bg-amber-50 text-amber-900'
                      : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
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
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600"
            >
              Papel no Sistema
            </label>
            <select
              id={`${formId}-papel`}
              value={papel}
              onChange={(event) => setPapel(event.target.value as PapelPessoa)}
              className="min-h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm font-medium text-slate-900"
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
              className="mb-1.5 block text-sm font-semibold text-slate-700"
            >
              {tipo === 'PJ' ? 'CNPJ' : 'CPF'}{' '}
              <span aria-hidden="true" className="text-red-600">
                *
              </span>
            </label>
            <input
              id={`${formId}-documento`}
              type="text"
              inputMode="numeric"
              value={documento}
              autoFocus
              onChange={(event) => {
                const masked = maskDocumentoInput(event.target.value, tipo);
                setDocumento(masked);
                if (documentoTouched) {
                  setDocError(validateDocumento(masked, tipo));
                }
                if (submitError) setSubmitError(null);
              }}
              onBlur={() => {
                setDocumentoTouched(true);
                setDocError(validateDocumento(documento, tipo));
              }}
              placeholder={tipo === 'PJ' ? '00.000.000/0000-00' : '000.000.000-00'}
              aria-invalid={Boolean(docError)}
              className={`min-h-11 w-full rounded-lg border bg-white px-3 text-sm text-slate-900 ${
                docError ? 'border-red-400' : 'border-slate-300'
              }`}
            />
            {docError && (
              <p className="mt-1 text-xs font-medium text-red-600">{docError}</p>
            )}
          </div>

          <div>
            <label
              htmlFor={`${formId}-telefone`}
              className="mb-1.5 block text-sm font-semibold text-slate-700"
            >
              Telefone / WhatsApp
            </label>
            <input
              id={`${formId}-telefone`}
              type="tel"
              inputMode="tel"
              value={telefone}
              onChange={(event) => setTelefone(maskTelefoneInput(event.target.value))}
              placeholder="(00) 00000-0000"
              className="min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor={`${formId}-razao`}
            className="mb-1.5 block text-sm font-semibold text-slate-700"
          >
            {tipo === 'PJ' ? 'Razão Social' : 'Nome Completo'}{' '}
            <span aria-hidden="true" className="text-red-600">
              *
            </span>
          </label>
          <input
            id={`${formId}-razao`}
            type="text"
            required
            value={razaoSocial}
            onChange={(event) => {
              setRazaoSocial(event.target.value);
              if (submitError) setSubmitError(null);
            }}
            placeholder={
              tipo === 'PJ' ? 'Ex.: DISTRIBUIDORA PAULISTA AUTO PECAS LTDA' : 'Ex.: João da Silva'
            }
            className="min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor={`${formId}-fantasia`}
              className="mb-1.5 block text-sm font-semibold text-slate-700"
            >
              {tipo === 'PJ' ? 'Nome Fantasia' : 'Apelido / Referência'}
            </label>
            <input
              id={`${formId}-fantasia`}
              type="text"
              value={nomeFantasia}
              onChange={(event) => setNomeFantasia(event.target.value)}
              placeholder="Opcional"
              className="min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900"
            />
          </div>

          <div>
            <label
              htmlFor={`${formId}-email`}
              className="mb-1.5 block text-sm font-semibold text-slate-700"
            >
              E-mail Comercial
            </label>
            <input
              id={`${formId}-email`}
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="compras@fornecedor.com.br"
              className="min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900"
            />
          </div>
        </div>
      </form>
    </ModalDialog>
  );
}
