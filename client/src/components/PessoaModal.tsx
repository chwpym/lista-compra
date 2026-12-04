import { useEffect, useId, useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ModalDialog } from '@/components/ModalDialog';
import { PessoaFormFields } from '@/components/pessoas/PessoaFormFields';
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
            className="min-h-10 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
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
        <PessoaFormFields
          formId={formId}
          tipo={tipo}
          onTipoChange={handleTipoChange}
          papel={papel}
          onPapelChange={setPapel}
          documento={documento}
          onDocumentoChange={(rawValue) => {
            const masked = maskDocumentoInput(rawValue, tipo);
            setDocumento(masked);
            if (documentoTouched) {
              setDocError(validateDocumento(masked, tipo));
            }
            if (submitError) setSubmitError(null);
          }}
          onDocumentoBlur={() => {
            setDocumentoTouched(true);
            setDocError(validateDocumento(documento, tipo));
          }}
          docError={docError}
          telefone={telefone}
          onTelefoneChange={setTelefone}
          razaoSocial={razaoSocial}
          onRazaoSocialChange={(val) => {
            setRazaoSocial(val);
            if (submitError) setSubmitError(null);
          }}
          nomeFantasia={nomeFantasia}
          onNomeFantasiaChange={setNomeFantasia}
          email={email}
          onEmailChange={setEmail}
          submitError={submitError}
        />
      </form>
    </ModalDialog>
  );
}
