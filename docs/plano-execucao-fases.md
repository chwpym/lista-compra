# Plano de Execução e Histórico de Fases — Sistema de Controle de Compras

Documento vivo com o acompanhamento oficial de todas as etapas, commits, migrations e entregas do **Sistema de Controle de Compras (Auto Peças)**.

Documentos relacionados:
- [diretrizes-arquitetura.md](./diretrizes-arquitetura.md) — Padrões de modularização (~250–300 linhas), SRP, Light/Dark Mode e 3 camadas no backend.
- [backlog-demandas.md](./backlog-demandas.md) — Demandas levantadas durante os testes em homologação.
- [skills/README.md](./skills/README.md) — Índice das skills de engenharia adotadas no repositório.

---

## Visão Geral das Fases

| Fase | Escopo | Status | Commit | Migrations |
| :--- | :--- | :--- | :--- | :--- |
| **Fase 1** | Fundação, schema PostgreSQL/Prisma, Auth JWT/Cookie, App Shell e setup Render | ✅ Concluída | `87ffb4e` / `6a36ec0` / `d0709e8` | `20261204000000_init` |
| **Fase 2** | Cadastros de Pessoas (PJ/PF), Produtos + Aba Códigos por Fornecedor e Importador TXT | ✅ Concluída | `3a3c6e7` | — |
| **Fase 3** | Caderno Digital (Lista a Comprar) e Geração/Gestão de Pedidos | ✅ Concluída | `a5b2709` | — |
| **Docs & Skills** | Diretrizes de arquitetura e skills de engenharia versionadas em `docs/` | ✅ Concluída | `9423b0a` | — |
| **Fase 3.5** | Tema Claro/Escuro/Sistema (Tailwind v4) e Modularização das Fases 2 e 3 | ✅ Concluída | `71197b7` | — |
| **Fase 3.6** | Melhorias de homologação: busca sob demanda em lote, CNPJ/CEP, estoque mínimo, paginação e CSV fornecedores | ✅ Concluída | `ded7b73` | `20261204180000_fase_3_6_melhorias` |
| **Fase 3.7** | Dashboard operacional como tela inicial (`/`) + Shell visual unificado sem linhas divisórias | ✅ Concluída | `1cb76f8` | — |
| **Fase 4** | Importação XML NF-e, Tela lado a lado De-Para, atualização de `ProdutoFornecedor` e recebimento parcial | ✅ Concluída | `3cba828` | — |
| **Fase 5** | PWA instalável (manifest, ícones, Service Worker) e polimento visual do shell (usuário único integrado ao menu) | ✅ Concluída | `a62f9b0` | — |
| **Fase 6** | Configurações (Admin): gestão de usuários, troca de senha própria e cadastro/edição de empresas | ✅ Concluída | `8a88fbf` | — |
| **Fase 7** | Histórico/comparativo de preços por fornecedor no produto + Relatório de compras por período/fornecedor | ✅ Concluída | `da10a4d` | — |
| **Fase 8** | Importador inteligente de produtos: detecção automática de TXT dinâmico por cabeçalho, TXT simplificado e CSV genérico | ✅ Concluída | `c9ac5a6` | — |
| **Fase 9** | Sistema de temas de cor via tokens `brand-*` (Azul SaaS, Petróleo/Ciano, Grafite e Âmbar Suave) e suavização visual | ✅ Concluída | `85fc002` | — |

---

## Detalhamento por Fase

### Fase 1 — Fundação & Infraestrutura (`87ffb4e`, `6a36ec0`, `d0709e8`)
- Monorepo `npm workspaces` (`client/` React + Vite + Tailwind v4 + TanStack Query; `server/` Fastify 5 + Prisma 6 + PostgreSQL).
- Modelagem completa das 10 tabelas (`Empresa`, `Usuario`, `Pessoa`, `Produto`, `ProdutoFornecedor`, `ListaCompraItem`, `Pedido`, `PedidoItem`, `XmlImportacao`, `XmlImportacaoItem`).
- Seed idempotente (`EMPRESA MATRIZ`, `ADMIN` e `BALCAO`), autenticação via cookie `HttpOnly` JWT, multi-empresa silenciosa, `render.yaml` para deploy unificado no Render e migration inicial `20261204000000_init`.

### Fase 2 — Cadastros & Importação ERP (`3a3c6e7`)
- CRUD de Pessoas (`PJ`/`PF`, validação de dígitos verificadores de CPF/CNPJ, inativação lógica).
- CRUD de Produtos (`codigoErp` opcional, normalização de EAN ignorando `"SEM GTIN"`, aba *Códigos por Fornecedor* com `ProdutoFornecedor`).
- Importador em lote de relatório de estoque `.TXT` (Windows-1252, layout colunar fixo, deduplicação e bulk upsert em lotes de 500 registros).

### Fase 3 — Caderno Digital & Gestão de Pedidos (`a5b2709`)
- Tela **Lista a Comprar** (`/lista`) com lançamento rápido de itens cadastrados ou avulsos (com opção de já salvar no cadastro sem código ERP), flag `Urgente`, observação, filtros por status e seleção múltipla.
- Geração transacional de **Pedidos** (`/pedidos` e `/pedidos/:id`) com trava contra compra duplicada (HTTP 409), sugestões de último valor/código de `ProdutoFornecedor`, cópia formatada para WhatsApp, impressão limpa e cancelamento com devolução opcional à lista.

### Docs & Skills (`9423b0a`)
- Formalização das diretrizes de engenharia em `docs/diretrizes-arquitetura.md` (meta de ~250–300 linhas por arquivo, SRP, 3 camadas no backend, Light/Dark Mode, sistema 100% genérico) e 6 skills adaptadas em `docs/skills/`.

### Fase 3.5 — Tema Claro/Escuro/Sistema & Modularização (`71197b7`)
- Suporte completo a **Claro / Escuro / Sistema** com `@custom-variant dark`, script anti-flash em `index.html`, `ThemeContext.tsx`, `ThemeToggle.tsx` e `@media print` sempre claro.
- Refatoração modular dos arquivos extensos das Fases 2 e 3 com paridade funcional estrita (21/21 testes passando).

### Fase 3.6 — Melhorias de Homologação (`ded7b73`)
- **Migration `20261204180000_fase_3_6_melhorias`:** `Pessoa.codigoErp` + campos opcionais de endereço, `Produto.estoqueMinimo` e `ListaCompraItem.quantidade` opcional (`null` = *"A definir"*).
- **Busca & Paginação:** modo `"Começa com"` (`startsWith`) + priorização de prefixo no modo `contains`; `Pagination.tsx` com `<<`, `< Ant`, campo numérico de página, `Próx >` e `>>`.
- **Lista a Comprar & Cadastro Rápido:** novo `SelecionarProdutosModal.tsx` com busca sob demanda (`Buscar` / `Enter`) e seleção múltipla em lote (`POST /api/lista-compra/lote`), atalhos `+ Novo Produto` / `+ Novo Fornecedor` e validação de quantidade ao gerar pedido.
- **Pessoas & Produtos:** proxy seguro de consultas CNPJ e CEP (`GET /api/consultas/cnpj/:cnpj` e `/cep/:cep`), importador CSV de fornecedores (`POST /api/pessoas/importar-csv` + `GET /api/pessoas/modelo-csv`), e `SugestoesReposicaoModal.tsx` via `GET /api/produtos/sugestoes-reposicao`.
- **Polimentos:** remoção do `×` duplicado, `formatRelativeDateBr` tratando diferença de relógio como `"agora"` e texto de WhatsApp omitindo `R$ 0,00` quando não há valor.
- **Validação:** 35/35 testes em 14 suítes passando e build completo sem erros.

### Fase 3.7 — Dashboard Inicial & Shell Visual Unificado (`1cb76f8`)
- Unificação visual do shell (`AppLayout.tsx`, `MobileDrawer.tsx`, `ThemeToggle.tsx`) removendo as linhas divisórias em "T" entre sidebar e cabeçalho e enquadrando `<main>` como painel contínuo.
- Endpoint `GET /api/dashboard` (`dashboard.routes.ts` + `dashboard.service.ts` executando consultas em paralelo via `Promise.all`) e tela inicial `/` (`DashboardPage.tsx` + subcomponentes em `components/dashboard/`) com KPIs clicáveis, ações rápidas e painéis de urgentes/pedidos em andamento, além de suporte a `?semCodigoErp=true` em `/produtos`.
- **Validação:** 40/40 testes em 18 suítes passando (`dashboard.service.test.ts` incluído) e build completo sem erros.

### Fase 4 — Importação XML NF-e, De-Para & Conferência (`3cba828`)
- Parser de XML NF-e (`fast-xml-parser` com `parseTagValue: false` preservando zeros à esquerda em `cProd`, `CNPJ`, `CEP`, `nNF` e `serie`), bloqueio de duplicidade por `chaveAcesso` (HTTP 409 `XML_DUPLICADO`) e cadastro automático de fornecedor a partir do `<emit>`.
- Motor De-Para em 3 níveis (`EXATO_FORNECEDOR`, `SUGESTAO_EAN` / `SUGESTAO_CODIGO`, `SEM_VINCULO`) + auto-vinculação a `PedidoItem` com saldo pendente.
- Conferência transacional (`POST /api/xml/:id/confirmar`) atualizando `ProdutoFornecedor` (data última compra, entrada e valor unitário convertido) e tratando recebimento parcial (`DEVOLVER_LISTA` criando novo `ListaCompraItem` com `origemPedidoItemId`, `AGUARDAR_NF` deixando pedido `PARCIAL`, ou `ENCERRAR`).
- Telas `/xml` (`XmlListPage.tsx`) e `/xml/:id` (`XmlConferenciaPage.tsx`) com grade lado a lado XML × Sistema/Pedido, cadastro rápido pré-preenchido e modo leitura pós-conferência.
- **Validação:** 58/58 testes em 21 suítes passando (`nfe-xml-parser`, `xml-matching`, `xml-conferencia`) e build completo sem erros.

### Fase 5 — PWA Instalável & Polimento Visual do Shell (`a62f9b0`)
- Removido bloco duplicado de usuário/Sair do cabeçalho desktop em `AppLayout.tsx` e integrado o rodapé de usuário à mesma superfície do menu (`AppLayout.tsx` e `MobileDrawer.tsx`), sem card/borda contrastante.
- Suporte completo a **PWA** com `vite-plugin-pwa`, ícones em `client/public/` (`favicon.svg`, `pwa-192x192.png`, `pwa-512x512.png`, `pwa-maskable-512x512.png`, `apple-touch-icon.png`), meta tags no `index.html`, `sw.js` com `navigateFallbackDenylist: [/^\/api\//]` e `/api/*` em `NetworkOnly`, e `Cache-Control: no-cache` no `server/src/app.ts`.
- Experiência de instalação e ciclo de vida via `usePwaInstall.ts` (botão condicional `Instalar App`) e `PwaStatusBar.tsx` (aviso de nova versão disponível + indicador offline).
- **Validação:** 58/58 testes em 21 suítes passando e build completo gerando `manifest.webmanifest`, `sw.js` e ícones sem erros.

### Fase 6 — Configurações: Usuários, Troca de Senha e Empresas (`8a88fbf`)
- Troca da própria senha para qualquer usuário autenticado (`PATCH /api/auth/alterar-senha`) e aba **Minha Conta** (`MinhaContaTab.tsx`).
- Gestão de usuários (`ADMIN` — `usuarios.routes.ts` / `usuarios.service.ts`): cadastro, edição de perfil (`ADMIN`/`BALCAO`), ativação/inativação lógica (com travas impedindo auto-inativação e remoção/inativação do último `ADMIN` ativo) e redefinição de senha (`UsuariosTab.tsx`, `UsuarioModal.tsx`, `RedefinirSenhaModal.tsx`).
- Gestão de empresas (`ADMIN` — `GET /api/empresas/todas` + CRUD em `empresas.routes.ts` / `empresas.service.ts`): personalização da matriz (`0001`), cadastro de novas filiais com consulta CNPJ integrada (`EmpresaModal.tsx`), trava impedindo desativar a última empresa ativa e invalidação imediata do `EmpresaContext`.
- **Validação:** 74/74 testes em 28 suítes passando (`usuarios.service.test.ts` e `empresas.service.test.ts` incluídos) e build completo sem erros.

### Fase 7 — Histórico de Preços & Relatórios de Compras (`da10a4d`)
- Regras puras de agregação e exportação (`relatorios-compras-regras.ts`, `relatorios-compras-agregacao.ts`, `relatorios-compras-csv.ts`) calculando preço unitário convertido, comparativo por fornecedor (`valorMedioPonderado` e `isMelhorPreco`), variação percentual cronológica e geração de CSV com BOM UTF-8 (`\uFEFF`) e separador `;`.
- Endpoints `GET /api/produtos/:produtoId/historico-precos`, `GET /api/relatorios/compras` e `GET /api/relatorios/compras/csv` (`relatorios.routes.ts` + `relatorios-compras.service.ts`).
- 3ª aba **Histórico de Preços** no `ProdutoModal.tsx` (`ProdutoHistoricoPrecosTab.tsx`) e nova tela **Relatórios** (`/relatorios` — `RelatoriosPage.tsx` com filtros rápidos, `FornecedorAutocomplete`, KPIs, ranking por fornecedor, top 20 peças, relação de NFs conferidas, exportação CSV e impressão em papel claro).
- **Validação:** 80/80 testes em 33 suítes passando (`relatorios-compras-regras.test.ts` incluído) e build completo sem erros.

### Fase 8 — Importador Inteligente de Produtos (`c9ac5a6`)
- Detecção automática no `ImportarErpModal.tsx` / `POST /api/produtos/importar-erp-txt` entre: **TXT Dinâmico por Cabeçalho** (`importador-erp-txt-dinamico.ts`, lendo posições das colunas pelo cabeçalho com rótulos mais longos primeiro e colunas delimitadoras), **TXT Simplificado** (retrocompatível) e **CSV Genérico** (`importador-produtos-csv.ts` + `GET /api/produtos/modelo-csv`).
- Bulk upsert inteligente em lotes de 500 registros (`importador-erp-txt.service.ts`) usando `COALESCE` para preservar `codigoFabricante`, `ean`, `aplicacao`, `unidade` e `estoqueMinimo` já gravados quando ausentes no relatório, sem poluir `ProdutosTable.tsx`/`ProdutosCards.tsx` (apenas exibição discreta do `codigoFabricante` quando diferente).
- **Validação:** 86/86 testes em 34 suítes passando (`importador-erp-txt.service.test.ts` + `importador-produtos-csv.test.ts`), dry-run em arquivo real de ~5,4 MB / 51.979 linhas (`25.363` produtos válidos em `1,2s`, `0` linhas inválidas) e build completo sem erros.

### Fase 9 — Sistema de Temas de Cor & Suavização Visual (`85fc002`)
- Design Tokens dinâmicos em `client/src/index.css` (`@theme inline` com `--color-brand-50..700` e `--color-brand-fg`) e anti-flash em `client/index.html`, permitindo alternar ao vivo entre **Azul SaaS** (padrão), **Petróleo / Ciano**, **Grafite Minimalista** e **Âmbar Suave**.
- `ThemeContext.tsx` e `AccentPicker.tsx` (variante compacta no cabeçalho/drawer/login e variante em cards em **Configurações → Minha Conta**), com sincronização entre abas.
- Hierarquia visual suavizada separando cor de marca (`brand-*` contido no menu/abas e sólido apenas no CTA primário) de alertas semânticos (`amber-*` translúcido apenas para pendências/avisos), ícones PWA atualizados para azul padrão e documentação atualizada em `diretrizes-arquitetura.md` e `taste-skill.md`.
- **Validação:** 86/86 testes passando, build completo (client + PWA + server) sem erros e backend intocado.
