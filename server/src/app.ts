import fs from 'node:fs';
import path from 'node:path';
import fastifyMultipart from '@fastify/multipart';
import fastifyStatic from '@fastify/static';
import Fastify, { type FastifyInstance } from 'fastify';
import { env } from './config/env';
import { registerAuthPlugins } from './plugins/auth';
import { registerErrorHandler } from './plugins/error-handler';
import { authRoutes } from './routes/auth.routes';
import { dashboardRoutes } from './routes/dashboard.routes';
import { empresasRoutes } from './routes/empresas.routes';
import { healthRoutes } from './routes/health.routes';
import { listaCompraRoutes } from './routes/lista-compra.routes';
import { pedidosRoutes } from './routes/pedidos.routes';
import { pessoasRoutes } from './routes/pessoas.routes';
import { produtoFornecedoresRoutes } from './routes/produto-fornecedores.routes';
import { produtosRoutes } from './routes/produtos.routes';
import { consultasRoutes } from './routes/consultas.routes';
import { relatoriosRoutes } from './routes/relatorios.routes';
import { usuariosRoutes } from './routes/usuarios.routes';
import { xmlRoutes } from './routes/xml.routes';

export async function buildApp(): Promise<FastifyInstance> {
  const app = Fastify({
    logger: env.NODE_ENV !== 'test',
    trustProxy: true,
  });

  registerErrorHandler(app);
  await registerAuthPlugins(app);
  await app.register(fastifyMultipart, {
    limits: {
      fileSize: 15 * 1024 * 1024, // 15 MB
      files: 1,
    },
  });

  await app.register(healthRoutes);
  await app.register(authRoutes);
  await app.register(usuariosRoutes);
  await app.register(empresasRoutes);
  await app.register(pessoasRoutes);
  await app.register(produtosRoutes);
  await app.register(produtoFornecedoresRoutes);
  await app.register(listaCompraRoutes);
  await app.register(pedidosRoutes);
  await app.register(consultasRoutes);
  await app.register(dashboardRoutes);
  await app.register(xmlRoutes);
  await app.register(relatoriosRoutes);

  const clientDistPath = path.resolve(__dirname, '../../client/dist');
  const indexHtmlPath = path.join(clientDistPath, 'index.html');
  const serveStaticSpa = env.NODE_ENV === 'production' && fs.existsSync(clientDistPath);

  if (serveStaticSpa) {
    await app.register(fastifyStatic, {
      root: clientDistPath,
      prefix: '/',
      wildcard: false,
      setHeaders: (res, filePath) => {
        const fileName = path.basename(filePath);
        if (
          fileName === 'sw.js' ||
          fileName === 'registerSW.js' ||
          fileName === 'manifest.webmanifest' ||
          fileName === 'index.html'
        ) {
          res.setHeader('Cache-Control', 'no-cache');
        }
      },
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
      return reply.header('Cache-Control', 'no-cache').sendFile('index.html');
    }

    return reply.status(404).send({
      error: 'Recurso não encontrado',
      code: 'NOT_FOUND',
    });
  });

  return app;
}
