# Backlog de Demandas e Melhorias (Testes em Homologação)

Registro contínuo de ajustes, melhorias de usabilidade e novas ideias levantadas durante os testes do sistema no Render.

---

## 1. Busca e Navegação (Produtos e Listagens)

- [x] **Modo "Começa com" na busca** — *Concluído na Fase 3.6 (`ded7b73`)*
  - Mantida busca padrão (`contains`) com priorização de prefixos na ordenação e adicionado checkbox/toggle **"Começa com"** (`startsWith`) em Produtos e Pessoas.
- [x] **Paginação completa (`Pagination.tsx`)** — *Concluído na Fase 3.6 (`ded7b73`)*
  - Botões **`<<`**, **`< Ant`**, campo numérico para digitar a página desejada, **`Próx >`** e **`>>`**.
- [x] **Polimento visual (campo de busca)** — *Concluído na Fase 3.6 (`ded7b73`)*
  - Ocultado o `::-webkit-search-cancel-button` nativo duplicado no CSS.

---

## 2. Reposição por Estoque Mínimo (Importação TXT)

- [x] **Estoque Mínimo opcional + Modal "Sugestões de Reposição"** — *Concluído na Fase 3.6 (`ded7b73`)*
  - Campo opcional `estoqueMinimo` em `Produto` (`null` por padrão para não alertar peças sem giro).
  - Modal **Sugestões de Reposição** (`GET /api/produtos/sugestoes-reposicao`) com seleção e envio em lote para a Lista a Comprar.

---

## 3. Importação em Lote de Fornecedores e Código ERP (Pessoas)

- [x] **Campo `codigoErp` + Importador CSV em Pessoas** — *Concluído na Fase 3.6 (`ded7b73`)*
  - Campo opcional `codigoErp` no cadastro de `Pessoa`.
  - Importador CSV (`POST /api/pessoas/importar-csv`, `;` ou `,`, UTF-8 e Windows-1252) com botão **"Baixar modelo CSV"** (`GET /api/pessoas/modelo-csv`).
  - *(Complemento previsto na Fase 4: cadastro automático por CNPJ na importação de XML da NF-e.)*

---

## 4. Lançamento na Lista a Comprar (Modal de Busca Sob Demanda + Seleção Múltipla + Quantidade Opcional)

- [x] **Modal de Seleção de Produtos com busca explícita (`Buscar` / `Enter`) e seleção múltipla** — *Concluído na Fase 3.6 (`ded7b73`)*
  - `SelecionarProdutosModal.tsx` busca apenas ao clicar em **Buscar** ou pressionar `Enter`, acumula seleção entre páginas/buscas e envia em lote via `POST /api/lista-compra/lote`.
- [x] **Quantidade opcional na Lista a Comprar** — *Concluído na Fase 3.6 (`ded7b73`)*
  - `ListaCompraItem.quantidade` opcional (`null` = *"A definir"*), com validação obrigatória (`> 0`) no `GerarPedidoModal`.

---

## 5. Botões de Cadastro Rápido (Atalhos)

- [x] **Atalhos de Cadastro Rápido** — *Concluído na Fase 3.6 (`ded7b73`)*
  - Atalhos `+ Novo Produto` (Lista / modal de seleção) e `+ Novo Fornecedor` (no `GerarPedidoModal`, já selecionando o fornecedor recém-criado).

---

## 6. Consulta de API de CNPJ e CEP (Cadastro de Pessoas/Fornecedores)

- [x] **Consultas automáticas de CNPJ e CEP** — *Concluído na Fase 3.6 (`ded7b73`)*
  - Proxy seguro no backend (`GET /api/consultas/cnpj/:cnpj` com BrasilAPI + fallback ReceitaWS; `GET /api/consultas/cep/:cep` com ViaCEP + fallback BrasilAPI CEP v2) e campos opcionais de endereço em `Pessoa`.

---

## 7. Polimento / Bugs Captados nos Prints

- [x] **`formatRelativeDateBr`** — *Concluído na Fase 3.6 (`ded7b73`)* (retorna `"agora"` para timestamps ligeiramente no futuro por diferença de relógio).
- [x] **Texto de Copiar para WhatsApp no Pedido** — *Concluído na Fase 3.6 (`ded7b73`)* (omite `— R$ 0,00` e `*Total estimado:* R$ 0,00` quando não houver valor).

---

## 8. Dashboard Inicial e Shell Visual Unificado

- [x] **Shell visual unificado (sem linhas divisórias cruzadas em "T")** — *Concluído na Fase 3.7 (`1cb76f8`)*
- [x] **Dashboard operacional como tela inicial (`/`)** — *Concluído na Fase 3.7 (`1cb76f8`)* (KPIs clicáveis, ações rápidas, painéis de itens recentes e pedidos em andamento)


---

## 9. PWA Instalável e Polimento Visual do Shell

- [x] **Remover usuário/Sair duplicado e integrar rodapé ao menu** — *Concluído na Fase 5 (`a62f9b0`)*
  - Remover bloco duplicado de usuário/Sair no canto superior direito do `<header>` desktop (`AppLayout.tsx`).
  - Remover borda/fundo de card no rodapé da sidebar (`AppLayout.tsx`) e do `MobileDrawer.tsx`, integrando à mesma cor do menu.
- [x] **Suporte completo a PWA** — *Concluído na Fase 5 (`a62f9b0`)*
  - Web App Manifest, ícones (`192x192`, `512x512`, `maskable`, `apple-touch-icon`), Service Worker para app shell com `/api/*` em `NetworkOnly`, botão discreto de instalação (`beforeinstallprompt`), aviso de atualização e indicador offline.
