# Skill: TypeScript Estrito & Contratos de Dados

* **Origem:** [mattpocock/skills](https://github.com/mattpocock/skills)

---

## Objetivo
Manter **zero `any`**, contratos fortemente tipados entre backend e frontend e validação rigorosa na fronteira de entrada (API, arquivos TXT e XML).

---

## Diretrizes Técnicas

### 1. Contratos Canônicos Centralizados
- Frontend: registrar interfaces e tipos compartilhados em `client/src/types/`.
- Backend: validar entradas HTTP com schemas **Zod** em `server/src/schemas/` e inferir tipos com `z.infer<typeof schema>`.
- Evitar duplicar tipos ligeiramente diferentes; preferir `Pick`, `Omit` ou `Partial` quando derivar DTOs de formulário.

### 2. Zero `any` Tolerado
- Nunca usar `any` (nem `as any`) para silenciar erros de compilação.
- Para payloads externos desconhecidos (ex.: árvore XML parseada, erros capturados em `catch`, respostas JSON), tipar como `unknown` e estreitar via Zod ou Type Guards (`error instanceof ApiError`).

### 3. Unions Discriminadas e Estados Explícitos
- Preferir enums/unions discriminadas (`'A_COMPRAR' | 'EM_PEDIDO' | 'CONCLUIDO' | 'CANCELADO'`, `'light' | 'dark' | 'system'`) em vez de combinações de booleanos que permitem estados impossíveis.

### 4. Compilação Limpa Obrigatória
- `npm run build` (`prisma generate`, `tsc -b` no client e `tsc` no server) deve concluir com **zero erros** antes de qualquer entrega.
