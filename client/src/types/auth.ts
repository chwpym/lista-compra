export type PerfilUsuario = 'ADMIN' | 'BALCAO';

export interface User {
  id: string;
  nome: string;
  email: string;
  perfil: PerfilUsuario;
}

export interface Empresa {
  id: string;
  codigoErp: string;
  razaoSocial: string;
  cnpj: string | null;
  ativa: boolean;
}
