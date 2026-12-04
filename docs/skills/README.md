# Índice de Skills de Engenharia — Sistema de Controle de Compras

Este diretório reúne as **skills e práticas de engenharia** adaptadas para este projeto. Manter essas diretrizes versionadas no repositório garante contexto permanente e consistente para qualquer sessão de arquitetura, desenvolvimento ou revisão.

---

## Mapa das Skills

| Arquivo | Origem / Referência | Papel no Projeto |
| :--- | :--- | :--- |
| [`ponytail-enxuto.md`](./ponytail-enxuto.md) | [DietrichGebert/ponytail](https://github.com/DietrichGebert/ponytail) | Código enxuto, anti-overengineering, reaproveitamento de componentes e zero dependências supérfluas. |
| [`taste-skill.md`](./taste-skill.md) | [Leonxlnx/taste-skill](https://github.com/Leonxlnx/taste-skill) | Direção visual operacional para balcão e compras, `tabular-nums`, contraste WCAG AA em Light/Dark e microtransições leves. |
| [`mobbin-ux.md`](./mobbin-ux.md) | [mobbin/skills](https://github.com/mobbin/skills) | Refatoração com paridade funcional estrita, microcopy direto (*plain writing*) e proteção em ações destrutivas. |
| [`typescript-pocock.md`](./typescript-pocock.md) | [mattpocock/skills](https://github.com/mattpocock/skills) | TypeScript estrito, zero `any`, contratos centralizados e validação de fronteira com `unknown` + Zod. |
| [`ub-mode-tdd.md`](./ub-mode-tdd.md) | [unclebob/ub-mode](https://github.com/unclebob/ub-mode) | TDD (Red-Green-Refactor) para parsers TXT/XML, matching De-Para, conversões, saldos e regras transacionais. |
| [`workflow-especificacao.md`](./workflow-especificacao.md) | [mattpocock/skills](https://github.com/mattpocock/skills) | Fluxo guiado por especificação: Arquitetura → Implementação por Fase → Testes/Build → Revisão & Commit. |

---

## Como Usar em Cada Fase

1. Antes de iniciar qualquer tarefa de código, leia `docs/diretrizes-arquitetura.md` e as skills aplicáveis aqui em `docs/skills/`.
2. Respeite o teto de **~250–300 linhas** por arquivo e o princípio de **código enxuto**.
3. Toda entrega só é considerada concluída com `npm test` e `npm run build` passando sem erros.
