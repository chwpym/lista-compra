# Skill: Design Taste Frontend (Operacional + Light/Dark)

* **Origem:** [Leonxlnx/taste-skill](https://github.com/Leonxlnx/taste-skill) e princípios leves de motion CSS

---

## Objetivo
Garantir aparência limpa, ergonômica e profissional para uso intenso no **balcão (desktop)** e ágil no **celular (mobile)**, tanto no **Modo Claro** quanto no **Modo Escuro**.

---

## Princípios Fundamentais

### 1. Alinhamento Óptico e Tipografia Numérica
- **`tabular-nums` obrigatório** em códigos de peça, quantidades, valores monetários (`R$ 1.234,56`), datas, números de pedido/NF e CPF/CNPJ para alinhamento vertical perfeito nas tabelas.

### 2. Paleta Semântica (Light & Dark — WCAG AA)
- **Superfícies neutras (Slate):**
  - Claro: fundo `bg-slate-50`, cards `bg-white`, bordas `border-slate-200`, texto `text-slate-900` / `text-slate-600`.
  - Escuro: fundo `dark:bg-slate-950`, cards/superfícies `dark:bg-slate-900`, superfícies elevadas `dark:bg-slate-800`, bordas `dark:border-slate-700/80`, texto `dark:text-slate-100` / `dark:text-slate-300`.
- **Ação primária e marca (`brand-*`):**
  - Controlada por Design Tokens dinâmicos (`bg-brand-600 text-brand-fg hover:bg-brand-700 dark:hover:bg-brand-500`) com **4 temas de cor** selecionáveis pelo usuário (`azul` padrão, `petroleo`, `grafite` e `ambar`).
  - **Hierarquia calma:** manter o botão primário (CTA único de destaque) como o único bloco sólido da tela; itens ativos de menu e abas devem usar realce contido (`bg-white text-brand-700 ring-1` no claro e `dark:bg-brand-500/15 dark:text-brand-300` no escuro), evitando blocos sólidos excessivos.
- **Estados semânticos:**
  - Sucesso / Vinculado / Concluído / Menor preço: `emerald` com contraste legível em fundo claro e escuro (ex.: `dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800`).
  - Alerta / Pendência (**reserva exclusiva do Âmbar**): usar `amber`/`orange` translúcido **apenas** para alertas semânticos reais (`A Comprar`, `Pendente`, `Parcial`, `Pendente Conferência`, `Sem código ERP`, `Abaixo do Estoque Mínimo`, `Sugestão EAN/Código`, `Offline`), nunca em blocos sólidos de navegação ou botões primários.
  - Urgente / Erro / Destrutivo: `red` / `rose` controlado, sem saturação cansativa.
- **Foco visível acessível:** manter `:focus-visible` evidente via `var(--brand-500)` / `var(--brand-400)` em botões, inputs, abas e links.

### 3. Densidade de Balcão e Ergonomia Mobile
- No desktop, priorizar leitura rápida de tabelas (evitar paddings exagerados que escondem colunas importantes).
- No mobile, manter área de toque mínima confortável (`min-h-10` / `min-h-11`, ~40–44px) e cards legíveis sem rolagem horizontal quebrada.

### 4. Estados Vazios, Carregamento e Microtransições
- Nenhuma listagem deve ficar em branco: exibir *empty state* claro com orientação e botão de ação quando aplicável.
- Usar transições CSS rápidas (`150ms–200ms`) para hover, modais e drawers, sempre respeitando `prefers-reduced-motion: reduce`.
