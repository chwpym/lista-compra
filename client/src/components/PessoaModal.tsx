import { useEffect, useId, useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ModalDialog } from '@/components/ModalDialog';
import type { PessoaEnderecoDraft } from '@/components/pessoas/PessoaEnderecoSection';
import { PessoaFormFields } from '@/components/pessoas/PessoaFormFields';
import { ApiError, apiFetch } from '@/lib/api';
import { formatCep, isValidCnpj, maskDocumentoInput, maskTelefoneInput, onlyDigits } from '@/lib/formatters';
import {
  buildInitialEndereco,
  buildPessoaPayload,
  EMPTY_ENDERECO,
  formatTelefoneSafe,
  hasAnyEndereco,
  validatePessoaDocumento,
} from '@/lib/pessoa-form';
import type {
  ConsultaCepResponse,
  ConsultaCnpjResponse,
  PapelPessoa,
  Pessoa,
  PessoaPayload,
  TipoPessoa,
} from '@/types/pessoas';

interface PessoaModalProps {
  isOpen: boolean;
  pessoa: Pessoa | null;
  onClose: () => void;
  onSaved?: (pessoa: Pessoa) => void;
}

export function PessoaModal({ isOpen, pessoa, onClose, onSaved }: PessoaModalProps) {
  const queryClient = useQueryClient();
  const formId = useId();

  const [codigoErp, setCodigoErp] = useState('');
  const [tipo, setTipo] = useState<TipoPessoa>('PJ');
  const [papel, setPapel] = useState<PapelPessoa>('FORNECEDOR');
  const [documento, setDocumento] = useState('');
  const [razaoSocial, setRazaoSocial] = useState('');
  const [nomeFantasia, setNomeFantasia] = useState('');
  const [telefone, setTelefone] = useState('');
  const [email, setEmail] = useState('');
  const [endereco, setEndereco] = useState<PessoaEnderecoDraft>(EMPTY_ENDERECO);
  const [enderecoOpen, setEnderecoOpen] = useState(false);

  const [documentoTouched, setDocumentoTouched] = useState(false);
  const [docError, setDocError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [cnpjLookupError, setCnpjLookupError] = useState<string | null>(null);
  const [cnpjLookupSuccess, setCnpjLookupSuccess] = useState<string | null>(null);
  const [cepError, setCepError] = useState<string | null>(null);
  const [cepSuccess, setCepSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const nextEndereco = buildInitialEndereco(pessoa);
    setCodigoErp(pessoa?.codigoErp ?? '');
    setTipo(pessoa?.tipo ?? 'PJ');
    setPapel(pessoa?.papel ?? 'FORNECEDOR');
    setDocumento(pessoa ? maskDocumentoInput(pessoa.documento, pessoa.tipo) : '');
    setRazaoSocial(pessoa?.razaoSocial ?? '');
    setNomeFantasia(pessoa?.nomeFantasia ?? '');
    setTelefone(formatTelefoneSafe(pessoa?.telefone));
    setEmail(pessoa?.email ?? '');
    setEndereco(nextEndereco);
    setEnderecoOpen(hasAnyEndereco(nextEndereco));
    setDocumentoTouched(false);
    setDocError(null);
    setSubmitError(null);
    setCnpjLookupError(null);
    setCnpjLookupSuccess(null);
    setCepError(null);
    setCepSuccess(null);
  }, [isOpen, pessoa]);

  const cnpjMutation = useMutation({
    mutationFn: (digits: string) => apiFetch<ConsultaCnpjResponse>(`/api/consultas/cnpj/${digits}`),
    onSuccess: ({ dados }) => {
      setCnpjLookupError(null);
      setCnpjLookupSuccess('Dados preenchidos pela consulta de CNPJ.');
      setRazaoSocial(dados.razaoSocial);
      if (dados.nomeFantasia) setNomeFantasia(dados.nomeFantasia);
      if (dados.telefone) setTelefone(maskTelefoneInput(dados.telefone));
      if (dados.email) setEmail(dados.email);

      const nextEndereco: PessoaEnderecoDraft = {
        cep: dados.cep ? formatCep(dados.cep) : endereco.cep,
        logradouro: dados.logradouro ?? endereco.logradouro,
        numero: dados.numero ?? endereco.numero,
        complemento: dados.complemento ?? endereco.complemento,
        bairro: dados.bairro ?? endereco.bairro,
        cidade: dados.cidade ?? endereco.cidade,
        uf: dados.uf ?? endereco.uf,
      };
      setEndereco(nextEndereco);
      if (hasAnyEndereco(nextEndereco)) setEnderecoOpen(true);
    },
    onError: (error) => {
      setCnpjLookupSuccess(null);
      setCnpjLookupError(
        error instanceof ApiError ? error.message : 'Não foi possível consultar o CNPJ.',
      );
    },
  });

  const cepMutation = useMutation({
    mutationFn: (digits: string) => apiFetch<ConsultaCepResponse>(`/api/consultas/cep/${digits}`),
    onSuccess: ({ dados }) => {
      setCepError(null);
      setCepSuccess('Endereço preenchido pelo CEP.');
      setEndereco((prev) => ({
        ...prev,
        cep: formatCep(dados.cep),
        logradouro: dados.logradouro ?? prev.logradouro,
        complemento: dados.complemento ?? prev.complemento,
        bairro: dados.bairro ?? prev.bairro,
        cidade: dados.cidade ?? prev.cidade,
        uf: dados.uf ?? prev.uf,
      }));
    },
    onError: (error) => {
      setCepSuccess(null);
      setCepError(error instanceof ApiError ? error.message : 'Não foi possível consultar o CEP.');
    },
  });

  const saveMutation = useMutation({
    mutationFn: (payload: PessoaPayload) =>
      pessoa
        ? apiFetch<{ pessoa: Pessoa }>(`/api/pessoas/${pessoa.id}`, { method: 'PUT', body: payload })
        : apiFetch<{ pessoa: Pessoa }>('/api/pessoas', { method: 'POST', body: payload }),
    onSuccess: (data) => {
      void queryClient.invalidateQueries({ queryKey: ['pessoas'] });
      void queryClient.invalidateQueries({ queryKey: ['fornecedores-autocomplete'] });
      onSaved?.(data.pessoa);
      onClose();
    },
    onError: (error) => {
      if (error instanceof ApiError) {
        if (error.details?.documento?.[0]) setDocError(error.details.documento[0]);
        setSubmitError(error.message);
      } else {
        setSubmitError('Erro ao salvar cadastro. Tente novamente.');
      }
    },
  });

  const handleConsultarCnpj = () => {
    const digits = onlyDigits(documento);
    if (!isValidCnpj(digits)) {
      setCnpjLookupSuccess(null);
      setCnpjLookupError('Informe um CNPJ válido com 14 dígitos para consultar.');
      return;
    }
    setCnpjLookupError(null);
    setCnpjLookupSuccess(null);
    cnpjMutation.mutate(digits);
  };

  const handleBuscarCep = () => {
    const digits = onlyDigits(endereco.cep);
    if (digits.length !== 8) {
      setCepSuccess(null);
      setCepError('Informe um CEP com 8 dígitos.');
      return;
    }
    setCepError(null);
    setCepSuccess(null);
    cepMutation.mutate(digits);
  };

  const handleTipoChange = (nextTipo: TipoPessoa) => {
    setTipo(nextTipo);
    setCnpjLookupError(null);
    setCnpjLookupSuccess(null);
    const remasked = maskDocumentoInput(documento, nextTipo);
    setDocumento(remasked);
    setDocError(documentoTouched ? validatePessoaDocumento(remasked, nextTipo) : null);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitError(null);
    setDocumentoTouched(true);

    const documentValidationError = validatePessoaDocumento(documento, tipo);
    setDocError(documentValidationError);
    if (documentValidationError) return;

    const built = buildPessoaPayload({
      codigoErp,
      tipo,
      papel,
      documento,
      razaoSocial,
      nomeFantasia,
      telefone,
      email,
      endereco,
    });
    if (built.cepError) {
      setEnderecoOpen(true);
      setCepError(built.cepError);
      return;
    }
    if (built.error || !built.payload) {
      setSubmitError(built.error ?? 'Dados inválidos.');
      return;
    }
    saveMutation.mutate(built.payload);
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
            disabled={saveMutation.isPending}
            className="min-h-10 rounded-lg bg-brand-600 px-5 text-sm font-semibold text-brand-fg shadow-xs transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60 dark:hover:bg-brand-500"
          >
            {saveMutation.isPending ? 'Salvando...' : isEditing ? 'Salvar Alterações' : 'Cadastrar'}
          </button>
        </>
      }
    >
      <form id={formId} onSubmit={handleSubmit} className="space-y-4" noValidate>
        <PessoaFormFields
          formId={formId}
          codigoErp={codigoErp}
          onCodigoErpChange={(val) => {
            setCodigoErp(val);
            if (submitError) setSubmitError(null);
          }}
          tipo={tipo}
          onTipoChange={handleTipoChange}
          papel={papel}
          onPapelChange={setPapel}
          documento={documento}
          onDocumentoChange={(rawValue) => {
            const masked = maskDocumentoInput(rawValue, tipo);
            setDocumento(masked);
            if (documentoTouched) setDocError(validatePessoaDocumento(masked, tipo));
            if (submitError) setSubmitError(null);
            if (cnpjLookupError) setCnpjLookupError(null);
            if (cnpjLookupSuccess) setCnpjLookupSuccess(null);
          }}
          onDocumentoBlur={() => {
            setDocumentoTouched(true);
            setDocError(validatePessoaDocumento(documento, tipo));
          }}
          docError={docError}
          isConsultingCnpj={cnpjMutation.isPending}
          cnpjLookupError={cnpjLookupError}
          cnpjLookupSuccess={cnpjLookupSuccess}
          onConsultarCnpj={handleConsultarCnpj}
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
          endereco={endereco}
          onEnderecoChange={(patch) => {
            setEndereco((prev) => ({ ...prev, ...patch }));
            if (cepError) setCepError(null);
          }}
          enderecoOpen={enderecoOpen}
          onEnderecoOpenChange={setEnderecoOpen}
          isSearchingCep={cepMutation.isPending}
          cepError={cepError}
          cepSuccess={cepSuccess}
          onBuscarCep={handleBuscarCep}
          submitError={submitError}
        />
      </form>
    </ModalDialog>
  );
}
