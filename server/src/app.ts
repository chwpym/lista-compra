import fs from 'node:fs';
import path from 'node:path';
import fastifyStatic from '@fastify/static';
import Fastify, { type FastifyInstance } from 'fastify';
import { env } from './config/env';
import { registerAuthPlugins } from './plugins/auth';
import { registerErrorHandler } from './plugins/error-handler';
import { authRoutes } from './routes/auth.routes';
import { empresasRoutes } from './routes/empresas.routes';
import { healthRoutes } from './routes/health.routes';

export async function buildApp(): Promise<FastifyInstance> {
  const app = Fastify({
    logger: env.NODE_ENV !== 'test',
    trustProxy: true,
  });

  registerErrorHandler(app);
  await registerAuthPlugins(app);

  await app.register(healthRoutes);
  await app.register(authRoutes);
  await app.register(empresasRoutes);

  const clientDistPath = path.resolve(__dirname, '../../client/dist');
  const indexHtmlPath = path.join(clientDistPath, 'index.html');
  const serveStaticSpa = env.NODE_ENV === 'production' && fs.existsSync(clientDistPath);

  if (serveStaticSpa) {
    await app.register(fastifyStatic, {
      root: clientDistPath,
      prefix: '/',
      wildcard: false,
    });
  }

  app.setNotFoundHandler((request, reply) => {
    if (request.url === '/api' || request.url.startsWith('/api/')) {
      return reply.status(404).send({
        error: 'Rota não encontrada',
        code: 'NOT_FOUND',
      });
    }

    if (serveStaticSpa && fs.existsSync(indexHtmlPath)) {
      return reply.sendFile('index.html');
    }

    return reply.status(404).send({
      error: 'Recurso não encontrado',
      code: 'NOT_FOUND',
    });
  });

  return app;
}
