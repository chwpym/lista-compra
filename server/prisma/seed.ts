import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import { PerfilUsuario, PrismaClient } from '@prisma/client';

const serverEnvPath = path.resolve(__dirname, '../.env');
const rootEnvPath = path.resolve(__dirname, '../../.env');

if (fs.existsSync(serverEnvPath)) {
  dotenv.config({ path: serverEnvPath });
}
if (fs.existsSync(rootEnvPath)) {
  dotenv.config({ path: rootEnvPath });
}

const prisma = new PrismaClient();

async function main() {
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'admin123';
  const adminHash = await bcrypt.hash(adminPassword, 10);
  const balcaoHash = await bcrypt.hash('balcao123', 10);

  const empresa = await prisma.empresa.upsert({
    where: { codigoErp: '0001' },
    update: {
      razaoSocial: 'ORIGINAL AUTO PECAS',
      ativa: true,
    },
    create: {
      codigoErp: '0001',
      razaoSocial: 'ORIGINAL AUTO PECAS',
      ativa: true,
    },
  });

  const admin = await prisma.usuario.upsert({
    where: { email: 'admin@original.local' },
    update: {
      nome: 'Administrador',
      perfil: PerfilUsuario.ADMIN,
      ativo: true,
    },
    create: {
      nome: 'Administrador',
      email: 'admin@original.local',
      senhaHash: adminHash,
      perfil: PerfilUsuario.ADMIN,
      ativo: true,
    },
  });

  const balcao = await prisma.usuario.upsert({
    where: { email: 'balcao@original.local' },
    update: {
      nome: 'Balcão',
      perfil: PerfilUsuario.BALCAO,
      ativo: true,
    },
    create: {
      nome: 'Balcão',
      email: 'balcao@original.local',
      senhaHash: balcaoHash,
      perfil: PerfilUsuario.BALCAO,
      ativo: true,
    },
  });

  console.log('Seed executado com sucesso:', {
    empresa: { id: empresa.id, codigoErp: empresa.codigoErp, razaoSocial: empresa.razaoSocial },
    usuarios: [admin.email, balcao.email],
  });
}

main()
  .catch((error) => {
    console.error('Erro ao executar seed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
