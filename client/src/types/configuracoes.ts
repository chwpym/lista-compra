import type { Empresa, PerfilUsuario } from '@/types/auth';

export interface UsuarioAdmin {
  id: string;
  nome: string;
  email: string;
  perfil: PerfilUsuario;
  ativo: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateUsuarioPayload {
  nome: string;
  email: string;
  senha: string;
  perfil: PerfilUsuario;
}

export interface UpdateUsuarioPayload {
  nome: string;
  email: string;
  perfil: PerfilUsuario;
}

export interface AlterarSenhaPayload {
  senhaAtual: string;
  novaSenha: string;
  confirmacaoNovaSenha: string;
}

export interface EmpresaPayload {
  codigoErp: string;
  razaoSocial: string;
  cnpj: string | null;
}

export type EmpresaAdmin = Empresa;
