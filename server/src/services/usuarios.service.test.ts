import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { PerfilUsuario } from '@prisma/client';
import { AppError } from '../lib/errors';
import { createUsuarioBodySchema } from '../schemas/usuarios.schemas';
import {
  normalizarEmail,
  validarAlteracaoPerfilUsuario,
  validarAlteracaoStatusUsuario,
} from './usuarios.service';

describe('usuarios.service', () => {
  describe('normalizarEmail', () => {
    it('remove espaços e converte para minúsculas', () => {
      assert.equal(normalizarEmail('  Admin@Loja.COM.BR  '), 'admin@loja.com.br');
      assert.equal(normalizarEmail('Balcao.01@Exemplo.Com'), 'balcao.01@exemplo.com');
    });

    it('schema de criação normaliza e-mail e valida senha mínima', () => {
      const parsed = createUsuarioBodySchema.parse({
        nome: '  Carlos Balcão  ',
        email: '  CARLOS@LOJA.COM  ',
        senha: 'segredo123',
        perfil: PerfilUsuario.BALCAO,
      });

      assert.equal(parsed.nome, 'Carlos Balcão');
      assert.equal(parsed.email, 'carlos@loja.com');
      assert.equal(parsed.perfil, PerfilUsuario.BALCAO);

      const invalido = createUsuarioBodySchema.safeParse({
        nome: 'Carlos',
        email: 'carlos@loja.com',
        senha: '123',
        perfil: PerfilUsuario.BALCAO,
      });
      assert.equal(invalido.success, false);
    });
  });

  describe('validarAlteracaoPerfilUsuario', () => {
    it('impede rebaixar o único ADMIN ativo para BALCAO', () => {
      assert.throws(
        () =>
          validarAlteracaoPerfilUsuario({
            usuarioAlvo: { id: 'u-1', perfil: PerfilUsuario.ADMIN, ativo: true },
            novoPerfil: PerfilUsuario.BALCAO,
            totalAdminsAtivos: 1,
          }),
        (error: unknown) =>
          error instanceof AppError &&
          error.statusCode === 400 &&
          error.code === 'LAST_ADMIN_PROTECTED',
      );
    });

    it('permite rebaixar um ADMIN quando existem 2 ou mais ADMINs ativos', () => {
      assert.doesNotThrow(() =>
        validarAlteracaoPerfilUsuario({
          usuarioAlvo: { id: 'u-1', perfil: PerfilUsuario.ADMIN, ativo: true },
          novoPerfil: PerfilUsuario.BALCAO,
          totalAdminsAtivos: 2,
        }),
      );
    });

    it('permite manter ADMIN ou alterar perfil de usuário já inativo', () => {
      assert.doesNotThrow(() =>
        validarAlteracaoPerfilUsuario({
          usuarioAlvo: { id: 'u-1', perfil: PerfilUsuario.ADMIN, ativo: true },
          novoPerfil: PerfilUsuario.ADMIN,
          totalAdminsAtivos: 1,
        }),
      );

      assert.doesNotThrow(() =>
        validarAlteracaoPerfilUsuario({
          usuarioAlvo: { id: 'u-2', perfil: PerfilUsuario.ADMIN, ativo: false },
          novoPerfil: PerfilUsuario.BALCAO,
          totalAdminsAtivos: 1,
        }),
      );
    });
  });

  describe('validarAlteracaoStatusUsuario', () => {
    it('impede auto-inativação da própria conta', () => {
      assert.throws(
        () =>
          validarAlteracaoStatusUsuario({
            usuarioAlvo: { id: 'u-logado', perfil: PerfilUsuario.ADMIN, ativo: true },
            novoAtivo: false,
            usuarioLogadoId: 'u-logado',
            totalAdminsAtivos: 3,
          }),
        (error: unknown) =>
          error instanceof AppError &&
          error.statusCode === 400 &&
          error.code === 'SELF_DEACTIVATION_FORBIDDEN',
      );
    });

    it('impede inativar o último ADMIN ativo', () => {
      assert.throws(
        () =>
          validarAlteracaoStatusUsuario({
            usuarioAlvo: { id: 'u-admin-1', perfil: PerfilUsuario.ADMIN, ativo: true },
            novoAtivo: false,
            usuarioLogadoId: 'u-outro',
            totalAdminsAtivos: 1,
          }),
        (error: unknown) =>
          error instanceof AppError &&
          error.statusCode === 400 &&
          error.code === 'LAST_ADMIN_PROTECTED',
      );
    });

    it('permite inativar usuário BALCAO ou ADMIN quando há outro ADMIN ativo', () => {
      assert.doesNotThrow(() =>
        validarAlteracaoStatusUsuario({
          usuarioAlvo: { id: 'u-balcao', perfil: PerfilUsuario.BALCAO, ativo: true },
          novoAtivo: false,
          usuarioLogadoId: 'u-admin',
          totalAdminsAtivos: 1,
        }),
      );

      assert.doesNotThrow(() =>
        validarAlteracaoStatusUsuario({
          usuarioAlvo: { id: 'u-admin-2', perfil: PerfilUsuario.ADMIN, ativo: true },
          novoAtivo: false,
          usuarioLogadoId: 'u-admin-1',
          totalAdminsAtivos: 2,
        }),
      );
    });

    it('permite reativar usuário inativo', () => {
      assert.doesNotThrow(() =>
        validarAlteracaoStatusUsuario({
          usuarioAlvo: { id: 'u-inativo', perfil: PerfilUsuario.BALCAO, ativo: false },
          novoAtivo: true,
          usuarioLogadoId: 'u-admin',
          totalAdminsAtivos: 1,
        }),
      );
    });
  });
});
