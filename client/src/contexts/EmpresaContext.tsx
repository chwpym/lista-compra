import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { apiFetch } from '@/lib/api';
import type { Empresa } from '@/types/auth';

const EMPRESA_STORAGE_KEY = 'lc_empresa_id';

interface EmpresaContextValue {
  empresas: Empresa[];
  empresaAtiva: Empresa | null;
  setEmpresaAtivaId: (id: string) => void;
  showSelector: boolean;
  isLoading: boolean;
}

const EmpresaContext = createContext<EmpresaContextValue | null>(null);

export function EmpresaProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAuth();
  const [selectedId, setSelectedId] = useState<string | null>(() => {
    try {
      return localStorage.getItem(EMPRESA_STORAGE_KEY);
    } catch {
      return null;
    }
  });

  const empresasQuery = useQuery({
    queryKey: ['empresas'],
    queryFn: async () => {
      const data = await apiFetch<{ empresas: Empresa[] }>('/api/empresas');
      return data.empresas;
    },
    enabled: isAuthenticated,
    staleTime: 10 * 60 * 1000,
  });

  const empresas = empresasQuery.data ?? [];
  const empresaAtiva =
    empresas.find((e) => e.id === selectedId) ?? empresas[0] ?? null;

  useEffect(() => {
    if (!empresaAtiva) return;
    if (selectedId !== empresaAtiva.id) {
      setSelectedId(empresaAtiva.id);
    }
    try {
      localStorage.setItem(EMPRESA_STORAGE_KEY, empresaAtiva.id);
    } catch {
      // Ignora indisponibilidade de storage
    }
  }, [empresaAtiva, selectedId]);

  const setEmpresaAtivaId = (id: string) => {
    setSelectedId(id);
    try {
      localStorage.setItem(EMPRESA_STORAGE_KEY, id);
    } catch {
      // Ignora indisponibilidade de storage
    }
  };

  return (
    <EmpresaContext.Provider
      value={{
        empresas,
        empresaAtiva,
        setEmpresaAtivaId,
        showSelector: empresas.length > 1,
        isLoading: empresasQuery.isLoading,
      }}
    >
      {children}
    </EmpresaContext.Provider>
  );
}

export function useEmpresa(): EmpresaContextValue {
  const ctx = useContext(EmpresaContext);
  if (!ctx) {
    throw new Error('useEmpresa deve ser utilizado dentro de EmpresaProvider');
  }
  return ctx;
}
