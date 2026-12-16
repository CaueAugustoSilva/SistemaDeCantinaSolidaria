# Testes de sistema / E2E com Playwright — Cantina Solidária

## Escopo (sem testes de autenticação)
Quatro suítes e 14 casos: **ST01 cadastro de produtos (CT01–CT06)**, **ST02 vitrine (CT07–CT09)**, **ST03 sacola (CT10–CT12)**, **ST04 meu perfil (CT13–CT14)**. Sessão autenticada é apenas **pré-condição** para interagir com funcionalidades de comprador e vendedor; não existe caso de login, logout, cadastro de conta ou recuperação de senha.

## Preparação obrigatória (Windows / VS Code)
1. Usar base/ambiente Supabase **de testes**, separado do ambiente de uso normal. Não publicar tokens nem senhas.
2. Iniciar backend com venv ativo em `src/backend`: `uvicorn app.main:app --reload`.
3. Iniciar frontend em `src/frontend`: `npm run dev`; confirmar `http://localhost:5173`.
4. Abrir terminal em `e2e/` e executar `npm install` e `npx playwright install chromium`.
5. Copiar `.env.test.example` para `.env.test`; preencher duas contas de testes (comprador e vendedor), oferta de outro vendedor e URL correta. O vendedor deve ter foto e perfil comercial habilitado para o cenário de cadastro.
6. Executar `npx playwright test --list` para verificar a descoberta dos 14 casos.
7. Rodar `npx playwright test --project=chromium` e depois `npx playwright show-report`.
8. Se quiser rodar um unico teste, por exemplo: `npx playwright test -g "CT06" --project=chromium`

## ST01: cadastro de produtos e isolamento
CT01–CT05 não criam produto. CT06 **cria produto sintético** e está bloqueado por padrão. Só em banco dedicado, altere `E2E_PERMITIR_CADASTRO=SIM` e execute CT06. Exemplo: `npx playwright test -g "CT06" --project=chromium`. O arquivo `fixtures/produto-teste.png` é uma imagem sintética sem dados pessoais. Apagar o produto criado ao terminar o teste na base isolada.

## Evidências e entregáveis
Após executar, completar `docs/testes/RELATORIO_EXECUCAO.md` com resultados observados por CT, erros e links para evidências. `playwright-report/` e `test-results/` são gerados localmente; revisar privacidade antes de publicar capturas ou traces. **SKIPPED não significa aprovado**. Publicar scripts no repositório, criar página Testes na GitHub Wiki a partir de `docs/testes/WIKI_TESTES.md`, registrar tarefas no Kanban.

## Observações
Nenhum código da aplicação é alterado por esta entrega. Os scripts usam seletores vistos na versão fornecida; ajustes futuros no formulário podem exigir revisão. Execute preferencialmente um caso por vez ao depurar. A suíte usa Chromium e não simula endpoints; exige aplicação e API funcionando. O cenário CT06 não remove automaticamente o produto, para evitar exclusão indevida.
