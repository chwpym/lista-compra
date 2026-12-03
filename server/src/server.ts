import { env } from './config/env';
import { buildApp } from './app';
import { prisma } from './lib/prisma';

async function start(): Promise<void> {
  const app = await buildApp();

  const shutdown = async (signal: string) => {
    app.log.info({ signal }, 'Encerrando servidor...');
    try {
      await app.close();
      await prisma.$disconnect();
      process.exit(0);
    } catch (error) {
      app.log.error(error, 'Erro ao encerrar servidor');
      process.exit(1);
    }
  };

  process.on('SIGINT', () => {
    void shutdown('SIGINT');
  });
  process.on('SIGTERM', () => {
    void shutdown('SIGTERM');
  });

  try {
    await app.listen({ host: '0.0.0.0', port: env.PORT });
  } catch (error) {
    app.log.error(error, 'Falha ao iniciar servidor Fastify');
    await prisma.$disconnect();
    process.exit(1);
  }
}

void start();
