# Skill: Workflow Guiado por Especificação

* **Origem:** [mattpocock/skills](https://github.com/mattpocock/skills)

---

## Objetivo
Eliminar ambiguidade antes da implementação e evitar retrabalho dividindo o projeto em fases pequenas, testáveis e versionadas.

---

## Fluxo do Projeto

```text
Alinhamento & Arquitetura (Chat Arquiteto)
  → Especificação da Fase (Prompt autocontido)
  → Implementação com Testes & Build (Chat Executor)
  → Revisão, Limpeza e Commit no GitHub (Chat Arquiteto)
```

### Papéis Claros
1. **Chat Arquiteto:**
   - Discute regras de negócio, decide stack/modelagem, mantém `docs/` atualizado, revisa entregas e realiza commits/pushes no repositório.
2. **Chat Executor:**
   - Lê `docs/diretrizes-arquitetura.md` e `docs/skills/`, executa apenas o escopo da fase solicitada, respeita o limite de ~250–300 linhas por arquivo, escreve testes unitários e valida `npm test` + `npm run build`.

---

## Regra Anti-Caos
- Conclua, teste e commite uma fase inteira antes de iniciar a próxima.
- Nunca misture código de fase futura antes da hora nem deixe `TODO` quebrado no repositório.
