# Backlog de Demandas e Melhorias (Testes em Homologação)

Registro contínuo de ajustes, melhorias de usabilidade e novas ideias levantadas durante os testes do sistema no Render.

---

## 1. Busca e Navegação (Produtos e Listagens)

1. **Modo "Começa com" na busca:**
   - Manter a busca padrão atual (`contains`), que funciona muito bem quando o usuário não sabe exatamente o início do código ou descrição.
   - Adicionar um checkbox/toggle **"Começa com"** (`startsWith`) para quando o usuário já sabe o nome/código da peça (ex.: buscar `vela` e retornar `VELA IGNIÇÃO...` direto, sem misturar `CABO VELA` antes).
   - *(Melhoria complementar)* No modo padrão (`contains`), priorizar na ordenação os itens que começam com o termo pesquisado antes dos que apenas contêm no meio.
2. **Paginação completa (`Pagination.tsx`):**
   - Incluir botões **`<<`** (primeira página), **`< Ant`**, **`Próx >`**, **`>>`** (última página) e um campo numérico para digitar o número da página desejada e navegar diretamente (conforme referência enviada pelo usuário).
3. **Polimento visual (campo de busca):**
   - Remover o botão `×` duplicado que aparece no `input type="search"` (ocultar `::-webkit-search-cancel-button` nativo no CSS ou usar `type="text"` mantendo apenas o botão de limpar customizado).

---

## 2. Reposição por Estoque Mínimo (Importação TXT)

- **Problema a evitar:** jogar peças automaticamente para a Lista a Comprar na importação do TXT pode poluir o caderno com itens antigos/sem giro que estão parados no estoque.
- **Solução proposta:**
  - Incluir campo opcional `estoqueMinimo` no cadastro de `Produto` (padrão `null` / desativado para não alertar peças sem giro).
  - Criar uma aba ou modal **"Sugestões de Reposição"** exibindo apenas produtos onde `estoqueMinimo > 0` e `estoqueErp <= estoqueMinimo` (excluindo os que já estão `A_COMPRAR` ou `EM_PEDIDO`).
  - O comprador revisa e seleciona quais itens deseja enviar para a Lista a Comprar com 1 clique.

---

## 3. Importação em Lote de Fornecedores e Código ERP (Pessoas)

- Adicionar campo opcional `codigoErp` no cadastro de `Pessoa` (código do fornecedor/cliente no ERP externo).
- Implementar importador genérico **CSV** em Pessoas (`/pessoas`) — aceitando `;` ou `,`, UTF-8 e Windows-1252 — com botão **"Baixar modelo CSV"** para importar fornecedores em lote (`upsert` por `documento` / `codigoErp`).
- Complementar ao cadastro automático por CNPJ que também acontecerá na importação de XML da NF-e (Fase 4).


---

## 4. Lançamento na Lista a Comprar (Modal de Busca Sob Demanda + Seleção Múltipla + Quantidade Opcional)

1. **Modal/Split de Seleção de Produtos com busca explícita (`Buscar` / `Enter`):**
   - Substituir (ou complementar) o dropdown inline do autocomplete que dispara ao focar/digitar por um **Modal amplo (ou painel split)** onde a busca **só executa ao clicar em "Buscar" ou pressionar `Enter`** (já trazendo suporte ao filtro `"Começa com"` e paginação completa).
   - Permitir **seleção múltipla via checkbox** nos resultados (ex.: pesquisar `"lampada"`, marcar vários modelos de uma vez e clicar em **"Adicionar X itens à Lista"** em lote).
2. **Quantidade opcional na Lista a Comprar:**
   - Permitir deixar `quantidade` em branco (`null` / *"A definir"*) ao lançar na lista, pois muitas empresas usam o caderno apenas para registrar quais itens faltam e só definem a quantidade na hora de cotar/gerar o pedido.
   - No modal **Gerar Pedido**, itens com quantidade em branco pedem/sugerem a quantidade ao comprador antes de confirmar.

---

## 5. Botões de Cadastro Rápido (Atalhos)

- Adicionar atalhos de **Cadastro Rápido** (`+ Novo Produto`, `+ Novo Fornecedor`) acessíveis diretamente de onde o usuário está operando (ex.: barra superior / Lista a Comprar / Modal Gerar Pedido / Modal de busca de produtos), sem precisar sair da tela atual.

---

## 6. Consulta de API de CNPJ e CEP (Cadastro de Pessoas/Fornecedores)

- Integrar consulta automática de **CNPJ** (via rota proxy no backend consultando BrasilAPI com fallback ReceitaWS) para preencher Razão Social, Nome Fantasia, telefone, e-mail e endereço em 1 clique.
- Integrar consulta automática de **CEP** (ViaCEP / BrasilAPI) — incluindo campos opcionais de endereço em `Pessoa` (`cep`, `logradouro`, `numero`, `complemento`, `bairro`, `cidade`, `uf`) via migration leve.

---

## 7. Polimento / Bugs Captados nos Prints

- `formatRelativeDateBr`: em datas de criação (`LANÇADO POR`), apareceu `"em 3 minutos"` no print por diferença de relógio entre servidor e navegador; ajustar para tratar timestamps ligeiramente no futuro como `"agora"` em datas passadas.
- Texto de **Copiar para WhatsApp** no Detalhe do Pedido: quando `valorUnitario` não for informado (nulo ou `0`), omitir `— R$ 0,00` da linha do item e omitir `*Total estimado:* R$ 0,00` quando o total estimado for nulo/zero.
