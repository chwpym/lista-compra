# Skill: Mobbin UX, Refatoração Segura & Plain Writing

* **Origem:** [mobbin/skills](https://github.com/mobbin/skills)

---

## Objetivo
Garantir que qualquer refatoração ou nova tela mantenha **paridade funcional estrita** e comunicação direta para quem opera compras e balcão no dia a dia.

---

## 1. Regras da Refatoração Segura
1. **Paridade Funcional Obrigatória:**
   - Ao quebrar um arquivo grande em subcomponentes ou serviços, **jamais remova** um campo, filtro, atalho de teclado (`Enter` para lançar rápido, `Esc` para fechar modal), validação ou botão existente.
2. **Estrutura antes de Cosmética:**
   - Confirme que fluxo de dados, validações e persistência continuam idênticos; só então aplique ajustes visuais.
3. **Auditoria de Casos de Borda:**
   - Verifique estados de loading, erro de API, lista vazia, modo escuro, impressão (`@media print`) e layout mobile.

---

## 2. Microcopy Direto (*Plain Writing*)
No balcão de auto peças, o usuário precisa bater o olho e agir rápido:

| Evitar | Preferir |
| :--- | :--- |
| "Por favor, clique abaixo para registrar este item" | **Adicionar à Lista** |
| "Deseja realmente cancelar esta operação agora?" | **Cancelar Pedido** |
| "Ocorreu uma falha de validação no documento" | **CNPJ inválido: informe os 14 dígitos** |
| "Nenhum registro localizado na base de dados" | **Nenhum item encontrado** |

---

## 3. Padrões de Segurança na Interface
- **Ações destrutivas isoladas:** botões como `Cancelar Pedido` ou `Remover` devem ficar visualmente separados da ação principal de salvar e exigir confirmação explícita.
- **Rodapés acessíveis em modais:** botões de `Cancelar` e `Confirmar / Salvar` sempre visíveis no rodapé do diálogo.
- **Saída clara em conflitos:** em erros como CNPJ duplicado, código de fornecedor já vinculado ou item já pedido por outro usuário, informar exatamente o motivo na mensagem.
