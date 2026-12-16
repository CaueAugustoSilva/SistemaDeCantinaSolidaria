# Suítes e procedimentos de teste

**Objetivo:** executar testes de sistema/E2E de quatro funcionalidades da Cantina Solidária, sem testar a autenticação.

## ST01 — Cadastro de produtos (CT01–CT06)
Pré-condição: vendedor de teste autenticado, perfil comercial com foto, backend e Supabase de testes disponíveis.
1. Entrar com a **conta de preparação** (não avaliar login) e navegar até `/vendedor/produtos`.
2. Abrir o modal pelo botão **Cadastrar produto**.
3. CT01: inspecionar campos e fechar com **Cancelar**.
4. CT02: deixar nome vazio; conferir bloqueio HTML `valueMissing`.
5. CT03: deixar categoria vazia; conferir bloqueio HTML `valueMissing`.
6. CT04: informar preço `0,00`, dados restantes válidos e imagem sintética; conferir mensagem de erro de preço.
7. CT05: preencher nome, preço `5,00` e categoria `Doces` sem foto; conferir bloqueio do navegador.
8. CT06: apenas no ambiente isolado, habilitar `E2E_PERMITIR_CADASTRO=SIM`, anexar `fixtures/produto-teste.png` e conferir criação de produto com nome exclusivo.
9. Após CT06, identificar e remover o produto de teste criado na **base de testes**, registrando a limpeza.

## ST02 — Vitrine (CT07–CT09)
Comprador de teste autenticado; abrir `/vitrine`, conferir filtros, busca sem resultado e botão **Limpar filtros**. Não cria registros.

## ST03 — Sacola (CT10–CT12)
Comprador de teste autenticado; garantir que a sacola esteja vazia; selecionar oferta ativa de outro vendedor; adicionar item e abrir `/sacola`. Testar aumento, remoção e recarga de forma independente. Ao fim, limpar **somente** a sacola de teste. Não confirmar pedidos.

## ST04 — Meu perfil (CT13–CT14)
Comprador de teste autenticado; abrir `/meu-perfil`; avaliar senha com 7 caracteres e confirmação divergente. Nenhuma troca de senha deve ser efetivada.

## Execução, isolamento e evidências
Registrar identificador CT, responsável, data/hora, commit, ambiente, entradas, esperado, observado, status e caminho do trace/captura. Execuções SKIPPED por falta de pré-condições são **bloqueadas/não executadas**, não aprovadas. Nunca limpar dados de produção. Um caso por `test()`, com preparação por `beforeEach`, conforme guia didático.
