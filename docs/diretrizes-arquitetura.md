# Diretrizes de Arquitetura e Engenharia — Sistema de Controle de Compras

Este documento define as regras de organização de código, limites de complexidade, padrão visual e arquitetura em camadas do **Sistema de Controle de Compras (Auto Peças)**.

---

## 1. Princípios Gerais de Arquitetura

1. **Responsabilidade Única (Single Responsibility Principle — SRP):**
   - **Páginas (`client/src/pages/`):** apenas orquestram layout, composição e conexão entre hooks e subcomponentes.
   - **Subcomponentes (`client/src/components/<dominio>/`):** renderizam partes específicas e coesas (barras de filtro, tabelas, cards mobile, formulários, modais).
   - **Hooks (`client/src/hooks/`):** encapsulam estado complexo, queries e mutations do TanStack Query.
   - **Utilitários (`client/src/lib/`):** contêm funções puras (formatação, máscaras, parsing, geração de texto para compartilhamento).
2. **Meta de Modularização (~250–300 linhas):**
   - Arquivos de componente, página, hook, schema ou rota devem mirar no máximo **~250 linhas** (com teto flexível de **~300 linhas** quando fizer sentido).
   - Nunca criar arquivos monolíticos de 500–1000+ linhas. Se um arquivo começar a crescer, extraia subcomponentes, hooks, schemas Zod e serviços antes de continuar adicionando funcionalidades.
3. **Sistema 100% Genérico:**
   - Nunca hardcodar nomes de empresa específica, ERP comercial ou nomes de arquivos proprietários em código, textos de UI, comentários, testes ou documentação.
4. **Tema Claro & Escuro (Light / Dark / System) e Paletas de Marca (`brand-*`):**
   - Suportar modos **Claro**, **Escuro** e **Sistema** via Tailwind CSS v4 (`@custom-variant dark (&:where(.dark, .dark *));` e `color-scheme: light dark`), combinados com **4 paletas calibradas de marca** (`azul` padrão *Azul SaaS*, `petroleo`, `grafite` e `ambar`) controladas via `data-accent` no `<html>` e mapeadas em `@theme inline` (`--color-brand-50`..`--color-brand-700` e `--color-brand-fg`) com script anti-flash em `client/index.html`.
   - Todas as telas, tabelas, cards, modais nativos (`<dialog>`) e formulários devem usar superfícies neutras Slate, tokens `brand-*` para marca/navegação ativa/CTAs/foco e reservar **Âmbar (`amber-*`) exclusivamente para alertas semânticos reais** (`A Comprar`, `Pendente`, `Parcial`, `Sem código ERP`, `Abaixo do Estoque Mínimo`, `Sugestão EAN/Código`, `Offline`), além de `emerald` (sucesso) e `red`/`rose` (erro/urgente), calibrados para WCAG AA nos dois modos.
   - Regras de impressão (`@media print`) devem forçar fundo claro e texto escuro para legibilidade em papel.

---

## 2. Estrutura Recomendada do Frontend (`client/src/`)

```text
client/src/
├── components/
│   ├── ui/                      # Componentes atômicos reutilizáveis (ModalDialog, Pagination, ThemeToggle, etc.)
│   ├── lista-compra/            # Subcomponentes da Lista a Comprar (filtros, quick-add, tabela, cards, barra de seleção)
│   ├── pedidos/                 # Subcomponentes de Pedidos e Detalhe (cabeçalho, itens, geração, cancelamento)
│   ├── produtos/                # Subcomponentes de Produtos (tabela, cards, aba fornecedores, importação ERP)
│   ├── pessoas/                 # Subcomponentes de Pessoas/Fornecedores (tabela, cards, modal)
│   └── xml/                     # Subcomponentes de Importação/Conferência de XML NF-e
├── contexts/                    # AuthContext, EmpresaContext, ThemeContext
├── hooks/                       # Hooks customizados (debounce, queries/mutations de domínio)
├── lib/                         # Cliente HTTP (api.ts), formatters, helpers puros
├── pages/                       # Composição das rotas (/lista, /pedidos, /xml, /produtos, /pessoas)
└── types/                       # Contratos TypeScript canônicos espelhando a API
```

---

## 3. Arquitetura em 3 Camadas no Backend (`server/src/`)

Para evitar arquivos de rotas gigantes e misturados com regra de negócio, o backend opera em 3 camadas:

1. **Camada de Rotas (`server/src/routes/` — Rotas Finas):**
   - Extração e validação de parâmetros/body com **Zod** (schemas em `server/src/schemas/`).
   - Autenticação e autorização (`authenticate`, `requireRole(...)`).
   - Chamada ao serviço correspondente e retorno HTTP padronizado (`200`, `201`, `400`, `404`, `409`, `413`).
2. **Camada de Serviços (`server/src/services/`):**
   - Regras de negócio puras e fluxos transacionais (`prisma.$transaction`).
   - Cálculos de saldo, fator de conversão, matching De-Para de fornecedores, parsers TXT/XML.
   - Funções críticas devem possuir testes unitários determinísticos (`*.test.ts`).
3. **Camada de Dados (`server/prisma/` e `server/src/lib/`):**
   - PostgreSQL via **Prisma ORM**, com consultas tipadas, constraints únicas (`chaveAcesso`, `(fornecedorId, codigoFornecedor)`, `codigoErp`) e suporte multi-empresa (`empresaId`).
   - Helpers compartilhados (`documento.ts`, `empresa.ts`, `errors.ts`).

---

## 4. Regras de Segurança, Integridade e Deploy

- **Autenticação:** JWT em cookie `HttpOnly` (`SameSite=Lax`, `Secure` em produção) e hash de senha com `bcryptjs`.
- **Auditoria:** `criadoPorId` e `importadoPorId` sempre extraídos de `request.authUser.id` no servidor, nunca do payload do cliente.
- **Concorrência e Idempotência:** operações críticas (geração de pedido a partir da lista, recebimento de XML) usam transações atômicas para evitar duplicidade de compras ou notas.
- **Deploy Leve (Render):** build único compilando `client/dist` servido pelo próprio Fastify em produção, conectado ao PostgreSQL gerenciado.
