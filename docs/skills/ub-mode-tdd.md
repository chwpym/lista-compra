# Skill: UB-Mode — TDD & Regras de Domínio Determinísticas

* **Origem:** [unclebob/ub-mode](https://github.com/unclebob/ub-mode)

---

## Objetivo
Garantir que nenhuma regra crítica de negócio, parser de arquivo ou cálculo de quantidade/preço fique sem testes automatizados determinísticos.

---

## Ciclo Red — Green — Refactor
1. **Red:** escrever primeiro o teste unitário descrevendo o comportamento esperado (ou o cenário de erro/concorrência).
2. **Green:** implementar a menor lógica limpa para o teste passar.
3. **Refactor:** remover duplicações, extrair helpers puros e conferir que todos os testes continuam verdes.

---

## Regras Críticas do Domínio de Compras

1. **Funções puras isoladas para teste:**
   - Parsers de relatório TXT do ERP e de XML da NF-e.
   - Motor de casamento (*De-Para*) por `(fornecedorId, cProd)`, `cEAN` (ignorando `"SEM GTIN"`) e código fabricante/ERP.
   - Cálculo de quantidade convertida via `fatorConversao`, saldo restante do pedido e decisão de recebimento parcial.
   - Validações de CPF/CNPJ e normalização de strings/decimais BR.
2. **Precisão Numérica Segura:**
   - No PostgreSQL (Prisma), quantidades e valores monetários usam `Decimal(14, 4)`.
   - Em cálculos em memória no TypeScript, usar helpers de arredondamento determinístico (ex.: 4 casas para quantidade, 2–4 casas para valores) para evitar imprecisões de ponto flutuante (`0.1 + 0.2 !== 0.3`).
3. **Verificação antes de finalizar:**
   - Rodar `npm test` (`tsx --test src/**/*.test.ts`) e garantir 100% de aprovação sem testes pulados.
