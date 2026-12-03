# Controle de Compras — Original Auto Peças

Sistema web rápido e responsivo para substituir o controle de compras em caderno de balcão, com suporte a multi-filial, catálogo integrado ao ERP CerTTus e conferência de NF-e via XML.

## Stack

- **Monorepo:** `npm workspaces` (`client` + `server`)
- **Frontend (`client/`):** React 19, Vite, TypeScript, Tailwind CSS v4, Lucide Icons, React Router, TanStack Query
- **Backend (`server/`):** Node.js, Fastify 5, TypeScript, Prisma ORM 6, PostgreSQL, Zod, `@fastify/cookie`, `@fastify/jwt`, `@fastify/static`, `bcryptjs`
- **Deploy:** Render Blueprint (`render.yaml` — 1 Web Service Node + 1 PostgreSQL)

## Pré-requisitos

- Node.js `>= 20`
- PostgreSQL rodando localmente ou em nuvem

## Rodando localmente

1. **Configure as variáveis de ambiente** copiando `.env.example` para `.env` na raiz (ou em `server/.env`):

```powershell
Copy-Item .env.example .env
```

Ajuste `DATABASE_URL` e `JWT_SECRET` conforme seu banco PostgreSQL local.

2. **Instale as dependências:**

```powershell
npm install
```

3. **Crie a primeira migration e gere o Prisma Client:**

```powershell
npm run db:migrate
```

4. **Execute o seed inicial (empresa padrão + usuários):**

```powershell
npm run db:seed
```

Credenciais padrão criadas pelo seed:
- **Admin:** `admin@original.local` / `admin123` (ou `SEED_ADMIN_PASSWORD`)
- **Balcão:** `balcao@original.local` / `balcao123`

5. **Inicie o ambiente de desenvolvimento (API + Vite com proxy `/api`):**

```powershell
npm run dev
```

- Frontend: `http://localhost:5173`
- API Healthcheck: `http://localhost:3000/api/health`

## Build de produção local

```powershell
npm run build
npm run start
```

Em produção (`NODE_ENV=production`), o Fastify serve a API em `/api/*` e os arquivos compilados de `client/dist` com fallback SPA para `index.html`.

## Deploy no Render

O arquivo `render.yaml` na raiz já provisiona:
- Banco PostgreSQL (`lista-compra-db`)
- Web Service Node (`lista-compra-web`) com:
  - `buildCommand`: `npm install && npm run db:generate && npm run build -w client && npm run build -w server`
  - `startCommand`: `npm run db:migrate:deploy && npm run start`
  - `healthCheckPath`: `/api/health`

Basta conectar o repositório no painel do Render via **Blueprint** e definir `SEED_ADMIN_PASSWORD` caso deseje rodar `npm run db:seed` após o primeiro deploy.
