import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { AppError } from '../lib/errors';
import { empresaBodySchema } from '../schemas/empresas.schemas';
import {
  normalizarCnpjOpcional,
  validarAlteracaoStatusEmpresa,
} from './empresas.service';

describe('empresas.service', () => {
  describe('normalizarCnpjOpcional', () => {
    it('retorna null quando CNPJ não é informado ou está em branco', () => {
      assert.equal(normalizarCnpjOpcional(undefined), null);
      assert.equal(normalizarCnpjOpcional(null), null);
      assert.equal(normalizarCnpjOpcional(''), null);
      assert.equal(normalizarCnpjOpcional('   '), null);
    });

    it('remove máscara e retorna 14 dígitos para CNPJ válido', () => {
      assert.equal(normalizarCnpjOpcional('11.222.333/0001-81'), '11222333000181');
      assert.equal(normalizarCnpjOpcional('11222333000181'), '11222333000181');
    });

    it('lança erro HTTP 400 para CNPJ inválido', () => {
      assert.throws(
        () => normalizarCnpjOpcional('11.222.333/0001-00'),
        (error: unknown) =>
          error instanceof AppError &&
          error.statusCode === 400 &&
          error.code === 'INVALID_CNPJ',
      );

      assert.throws(
        () => normalizarCnpjOpcional('12345'),
        (error: unknown) =>
          error instanceof AppError &&
          error.statusCode === 400 &&
          error.code === 'INVALID_CNPJ',
      );
    });

    it('valida CNPJ opcional no schema Zod da empresa', () => {
      const semCnpj = empresaBodySchema.safeParse({
        codigoErp: '0001',
        razaoSocial: 'Auto Peças Matriz Ltda',
        cnpj: '',
      });
      assert.equal(semCnpj.success, true);

      const cnpjValido = empresaBodySchema.safeParse({
        codigoErp: '0002',
        razaoSocial: 'Auto Peças Filial Ltda',
        cnpj: '11.222.333/0001-81',
      });
      assert.equal(cnpjValido.success, true);

      const cnpjInvalido = empresaBodySchema.safeParse({
        codigoErp: '0003',
        razaoSocial: 'Auto Peças Inválida Ltda',
        cnpj: '11.111.111/1111-11',
      });
      assert.equal(cnpjInvalido.success, false);
    });
  });

  describe('validarAlteracaoStatusEmpresa', () => {
    it('impede inativar a última empresa ativa do sistema', () => {
      assert.throws(
        () =>
          validarAlteracaoStatusEmpresa({
            empresaAlvo: { id: 'emp-1', ativa: true },
            novaAtiva: false,
            totalEmpresasAtivas: 1,
          }),
        (error: unknown) =>
          error instanceof AppError &&
          error.statusCode === 400 &&
          error.code === 'LAST_ACTIVE_COMPANY_PROTECTED',
      );
    });

    it('permite inativar empresa quando há 2 ou mais empresas ativas', () => {
      assert.doesNotThrow(() =>
        validarAlteracaoStatusEmpresa({
          empresaAlvo: { id: 'emp-2', ativa: true },
          novaAtiva: false,
          totalEmpresasAtivas: 2,
        }),
      );
    });

    it('permite reativar empresa inativa mesmo com apenas 1 ativa', () => {
      assert.doesNotThrow(() =>
        validarAlteracaoStatusEmpresa({
          empresaAlvo: { id: 'emp-2', ativa: false },
          novaAtiva: true,
          totalEmpresasAtivas: 1,
        }),
      );
    });
  });
});
