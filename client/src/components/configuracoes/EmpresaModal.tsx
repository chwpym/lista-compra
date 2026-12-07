import { useEffect, useId, useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import { ModalDialog } from '@/components/ModalDialog';
import { ApiError, apiFetch } from '@/lib/api';
import { formatCnpj, isValidCnpj, onlyDigits } from '@/lib/formatters';
import type { EmpresaAdmin, EmpresaPayload } from '@/types/configuracoes';
import type { ConsultaCnpjResponse } from '@/types/pessoas';

interface EmpresaModalProps {
  isOpen: boolean;
  empresa: EmpresaAdmin | null;
  onClose: () => void;
}

export function EmpresaModal({ isOpen, empresa, onClose }: EmpresaModalProps) {
  const queryClient = useQueryClient();
  const formId = useId();

  const [codigoErp, setCodigoErp] = useState('');
  const [razaoSocial, setRazaoSocial] = useState('');
  const [cnpj, setCnpj] = useState('');
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [cnpjLookupError, setCnpjLookupError] = useState<string | null>(null);
  const [cnpjLookupSuccess, setCnpjLookupSuccess] = useState<string | null>(null);

  const isEditing = Boolean(empresa);

  useEffect(() => {
    if (!isOpen) return;
    setCodigoErp(empresa?.codigoErp ?? '');
    setRazaoSocial(empresa?.razaoSocial ?? '');
    setCnpj(empresa?.cnpj ? formatCnpj(empresa.cnpj) : '');
    setSubmitError(null);
    setCnpjLookupError(null);
    setCnpjLookupSuccess(null);
  }, [isOpen, empresa]);

  const cnpjMutation = useMutation({
    mutationFn: (digits: string) => apiFetch<ConsultaCnpjResponse>(`/api/consultas/cnpj/${digits}`),
    onSuccess: ({ dados }) => {
      setCnpjLookupError(null);
      setCnpjLookupSuccess('Razão Social preenchida pela consulta de CNPJ.');
      setRazaoSocial(dados.razaoSocial);
    },
    onError: (error) => {
      setCnpjLookupSuccess(null);
      setCnpjLookupError(
        error instanceof ApiError ? error.message : 'Não foi possível consultar o CNPJ.',
      );
    },
  });

  const saveMutation = useMutation({
    mutationFn: (payload: EmpresaPayload) =>
      empresa
        ? apiFetch<{ empresa: EmpresaAdmin }>(`/api/empresas/${empresa.id}`, {
            method: 'PUT',
            body: payload,
          })
        : apiFetch<{ empresa: EmpresaAdmin }>('/api/empresas', {
            method: 'POST',
            body: payload,
          }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['empresas'] });
      onClose();
    },
    onError: (error) => {
      if (error instanceof ApiError) {
        const firstFieldError = error.details
          ? Object.values(error.details).flat()[0]
          : undefined;
        setSubmitError(firstFieldError ?? error.message);
      } else {
        setSubmitError('Não foi possível salvar a empresa. Tente novamente.');
      }
    },
  });

  const handleConsultarCnpj = () => {
    const digits = onlyDigits(cnpj);
    if (!isValidCnpj(digits)) {
      setCnpjLookupSuccess(null);
      setCnpjLookupError('Informe um CNPJ válido com 14 dígitos para consultar.');
      return;
    }
    setCnpjLookupError(null);
    setCnpjLookupSuccess(null);
    cnpjMutation.mutate(digits);
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    setSubmitError(null);

    if (!codigoErp.trim()) {
      setSubmitError('Informe o código ERP da empresa.');
      return;
    }
    if (razaoSocial.trim().length < 2) {
      setSubmitError('Informe a Razão Social (mínimo 2 caracteres).');
      return;
    }

    const cnpjDigits = onlyDigits(cnpj);
    if (cnpjDigits.length > 0 && !isValidCnpj(cnpjDigits)) {
      setSubmitError('CNPJ inválido. Informe 14 dígitos válidos ou deixe em branco.');
      return;
    }

    saveMutation.mutate({
      codigoErp: codigoErp.trim(),
      razaoSocial: razaoSocial.trim(),
      cnpj: cnpjDigits.length > 0 ? cnpjDigits : null,
    });
  };

  return (
    <ModalDialog
      isOpen={isOpen}
      onClose={onClose}
      size="md"
      title={isEditing ? 'Editar Empresa' : 'Nova Empresa / Filial'}
      subtitle={
        isEditing
          ? 'Atualize os dados da empresa. As alterações refletem imediatamente no sistema.'
          : 'Cadastre uma nova empresa ou filial. Com 2+ empresas ativas, o seletor aparece no topo.'
      }
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-10 items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            Cancelar
          </button>
          <button
            type="submit"
            form={formId}
            disabled={saveMutation.isPending}
            className="inline-flex min-h-10 items-center justify-center rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-brand-fg shadow-xs transition hover:bg-brand-700 disabled:opacity-50 dark:hover:bg-brand-500"
          >
            {saveMutation.isPending
              ? 'Salvando...'
              : isEditing
                ? 'Salvar Alterações'
                : 'Criar Empresa'}
          </button>
        </>
      }
    >
      <form id={formId} onSubmit={handleSubmit} className="space-y-4">
        {submitError && (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700 dark:border-red-900/70 dark:bg-red-950/50 dark:text-red-300"
          >
            {submitError}
          </div>
        )}

        <div>
          <label
            htmlFor={`${formId}-codigo-erp`}
            className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-200"
          >
            Código ERP *
          </label>
          <input
            id={`${formId}-codigo-erp`}
            type="text"
            value={codigoErp}
            onChange={(event) => setCodigoErp(event.target.value)}
            placeholder="Ex.: 0001"
            required
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm tabular-nums text-slate-900 shadow-xs focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>

        <div>
          <label
            htmlFor={`${formId}-cnpj`}
            className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-200"
          >
            CNPJ (opcional)
          </label>
          <div className="flex gap-2">
            <input
              id={`${formId}-cnpj`}
              type="text"
              inputMode="numeric"
              value={cnpj}
              onChange={(event) => {
                setCnpj(formatCnpj(event.target.value));
                setCnpjLookupError(null);
                setCnpjLookupSuccess(null);
              }}
              placeholder="00.000.000/0000-00"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm tabular-nums text-slate-900 shadow-xs focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
            <button
              type="button"
              onClick={handleConsultarCnpj}
              disabled={cnpjMutation.isPending}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <Search className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{cnpjMutation.isPending ? 'Consultando...' : 'Consultar CNPJ'}</span>
            </button>
          </div>
          {cnpjLookupError && (
            <p className="mt-1 text-xs text-red-600 dark:text-red-400">{cnpjLookupError}</p>
          )}
          {cnpjLookupSuccess && (
            <p className="mt-1 text-xs text-emerald-700 dark:text-emerald-400">
              {cnpjLookupSuccess}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor={`${formId}-razao-social`}
            className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-200"
          >
            Razão Social *
          </label>
          <input
            id={`${formId}-razao-social`}
            type="text"
            value={razaoSocial}
            onChange={(event) => setRazaoSocial(event.target.value)}
            placeholder="Ex.: Auto Peças Central Ltda"
            required
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-xs focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>
      </form>
    </ModalDialog>
  );
}
