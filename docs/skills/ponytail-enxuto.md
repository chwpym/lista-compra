# Skill: Ponytail — Código Enxuto (Anti-Overengineering)

* **Origem:** [DietrichGebert/ponytail](https://github.com/DietrichGebert/ponytail)

---

## Objetivo Central
Evitar soluções maiores do que o problema exige. Inspecionar o que já existe no repositório, reaproveitar componentes/helpers e **só adicionar abstrações ou dependências quando forem estritamente necessárias**.

> **"Enxuto" não significa cortar qualidade:** nunca remova validação, acessibilidade, segurança, testes ou requisitos funcionais. O alvo é eliminar **complexidade acidental**.

---

## Regras Práticas no Projeto

1. **Inspecione antes de criar:**
   - Antes de escrever um modal, paginação, autocomplete ou formatador novo, verifique `client/src/components/`, `client/src/lib/` e `server/src/lib/`.
2. **Prefira recursos nativos e leves:**
   - Use `<dialog>` nativo, Tailwind CSS v4 (inclusive para Dark Mode com `@custom-variant dark`), Fetch API e `node:test` / `tsx --test` em vez de instalar bibliotecas pesadas sem necessidade.
3. **Sem abstrações prematuras:**
   - Extraia subcomponentes e serviços para respeitar o limite de ~250–300 linhas e manter clareza (SRP), mas sem criar fábricas genéricas ou camadas vazias que só repassam chamadas.
4. **Fatias verticais verificáveis:**
   - Cada entrega deve funcionar de ponta a ponta (banco → API → UI) e ser validada com `npm test` e `npm run build`.
