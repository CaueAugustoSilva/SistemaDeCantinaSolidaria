# Testes — Sistema de Cantina Solidária (IFRJ)

## Escopo
Testes E2E/sistema de quatro funcionalidades: **ST01 Cadastro de Produtos (CT01–CT06)**, **ST02 Vitrine (CT07–CT09)**, **ST03 Sacola (CT10–CT12)** e **ST04 Meu Perfil (CT13–CT14)**. **Não há casos de teste de autenticação**, conforme orientação docente. Usar Playwright e técnicas de equivalência e valores-limite.

## Artefatos no repositório
- [Especificação dos casos de teste](https://github.com/CaueAugustoSilva/SistemaDeCantinaSolidaria/blob/main/tests/CASOS_DE_TESTE.md)
- [Procedimentos e suítes](https://github.com/CaueAugustoSilva/SistemaDeCantinaSolidaria/blob/main/tests/PROCEDIMENTOS.md)
- [Matriz de rastreabilidade](https://github.com/CaueAugustoSilva/SistemaDeCantinaSolidaria/blob/main/tests/MATRIZ_RASTREABILIDADE.md)
- [Relatório de execução](https://github.com/CaueAugustoSilva/SistemaDeCantinaSolidaria/blob/main/tests/RELATORIO_EXECUCAO.md)
- [Scripts Playwright](https://github.com/CaueAugustoSilva/SistemaDeCantinaSolidaria/tree/main/e2e/tests/e2e)
- [Como executar](https://github.com/CaueAugustoSilva/SistemaDeCantinaSolidaria/blob/main/e2e/README_TESTES.md)

## Execução e resultados
Iniciar backend/frontend localmente, preparar **contas e ofertas de testes**, executar `cd e2e && npm install && npx playwright install chromium && npx playwright test --project=chromium`. Abrir `npx playwright show-report` e preencher relatório com resultados reais. **Execução ainda pendente**; não há aprovação presumida.

## Kanban e incidentes
Registrar planejamento, especificação, automação, execução, análise de falhas e publicação no GitHub Projects. Ver `tests/KANBAN_TESTES.csv`. Relatar defeitos identificados no GitHub Issues com passos e evidências.
