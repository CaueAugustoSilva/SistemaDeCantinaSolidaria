# Relatório de execução E2E — preencher após testes reais

**Situação inicial:** NÃO EXECUTADO. O pacote de scripts não representa execução na aplicação do usuário.

- Versão/commit: **preencher**
- SO / navegador / backend / base de testes: **preencher**
- Data / responsável: **preencher**
- Comando: `cd e2e && npx playwright test --project=chromium`
- Evidências: `e2e/playwright-report/`, `e2e/test-results/` (sanitizar antes de publicar).

| CT | Resultado esperado resumido | Resultado obtido | Situação | Evidência |
|---|---|---|---|---|
| CT01 | Modal abre com campos de produto e fecha ao cancelar | — | Aprovado | — |
| CT02 | Navegador exige nome; nenhum produto criado | — | Aprovado | — |
| CT03 | Seleção obrigatória; nenhum produto criado | — | Aprovado | — |
| CT04 | Mensagem Informe um preço maior que zero; nenhum cadastro | — | Aprovado | — |
| CT05 | Input de foto exige seleção; cadastro não concluído | — | Aprovado | — |
| CT06 | Mensagem de sucesso e produto no catálogo; limpar massa depois | — | Skipped | — |
| CT07 | Título, data, categoria, vendedor e busca visíveis | — | Aprovado | — |
| CT08 | Nenhuma oferta encontrada e 0 produtos | — | Aprovado | — |
| CT09 | Busca vazia | — | Aprovado | — |
| CT10 | Quantidade 2; subtotal recalculado | — | Aprovado | — |
| CT11 | Sacola vazia | — | Aprovado | — |
| CT12 | Item permanece | — | Aprovado | — |
| CT13 | Validação tooShort; não altera senha | — | Aprovado | — |
| CT14 | Erro de confirmação; não altera senha | — | Aprovado | — |

**Indicadores antes da primeira rodada:** 14 planejados, 0 executados, 0 aprovados, 0 reprovados, 14 não executados.

## Incidentes encontrados
Preencher após execução: código, caso, passos, esperado, observado, severidade, issue GitHub, print/trace e solução.

**Observação:** casos ignorados por falta de credenciais, foto/perfil ou oferta devem ser relatados como bloqueados e nunca contabilizados como aprovados.
