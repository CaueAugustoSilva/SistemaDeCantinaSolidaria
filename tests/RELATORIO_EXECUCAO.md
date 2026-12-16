# RELATÓRIO DE EXECUÇÃO DE TESTES DE SOFTWARE

**Projeto:** Sistema de Cantina Solidária — IFRJ  
**Instituição:** Instituto Federal do Rio de Janeiro — Campus Niterói  
**Tipo de teste:** Testes funcionais End-to-End (E2E) / Testes de Sistema  
**Ferramenta:** Playwright  
**Navegador:** Chromium  
**Data da execução:** 16/12/2026  
**Resultado final:** 14 casos aprovados (100%)

---

## 1. Introdução

Este relatório apresenta os resultados da execução dos testes funcionais automatizados desenvolvidos para o Sistema de Cantina Solidária, aplicação web destinada à organização da comercialização de alimentos e bebidas entre integrantes da comunidade acadêmica do IFRJ.

A atividade teve como finalidade aplicar técnicas de testes de software para verificar o funcionamento de funcionalidades selecionadas do sistema, identificar possíveis falhas e avaliar o atendimento aos comportamentos esperados.

Os testes foram implementados com a ferramenta Playwright, utilizando o navegador Chromium para simular interações dos usuários com a aplicação.

Foram selecionadas quatro funcionalidades: cadastro de produtos, consulta à vitrine, gerenciamento da sacola de compras e validações do perfil do usuário. Conforme a delimitação da atividade, não foram incluídos casos de teste destinados a avaliar a autenticação.

## 2. Ambiente de execução

Os testes foram executados em ambiente local, utilizando a seguinte estrutura:

| Componente | Tecnologia / Configuração |
|---|---|
| Frontend | React com Vite |
| Backend | Python com FastAPI |
| Banco de dados | Supabase / PostgreSQL |
| Automação | Playwright |
| Navegador | Chromium |
| Endereço do frontend | `http://localhost:5173` |
| Endereço do backend | `http://127.0.0.1:8000` |
| Execução | 1 worker |
| Quantidade de casos | 14 |

Foram utilizadas contas de comprador e vendedor como pré-condições para acessar as funcionalidades avaliadas. O processo de autenticação não foi objeto dos testes.

Os casos automatizados foram organizados em quatro arquivos:

- `01-produtos.spec.js`
- `02-vitrine.spec.js`
- `03-sacola.spec.js`
- `04-perfil.spec.js`

## 3. Planejamento dos testes

Os casos foram organizados em quatro suítes de teste.

| Suíte | Funcionalidade | Quantidade de casos |
|---|---|---:|
| ST01 | Cadastro de produtos pelo vendedor | 6 |
| ST02 | Consulta à vitrine e filtros | 3 |
| ST03 | Gerenciamento da sacola | 3 |
| ST04 | Validações do Meu perfil | 2 |
| **Total** | **4 funcionalidades** | **14** |

Foram utilizadas técnicas de particionamento em classes de equivalência e análise de valores-limite, quando aplicáveis.

Os cenários contemplaram tanto entradas válidas quanto inválidas, permitindo verificar o comportamento esperado da aplicação diante de diferentes condições.

## 4. Resultados da execução final

Na execução final, realizada em 16/12/2026, os 14 casos de teste foram concluídos com sucesso.

| Indicador | Resultado |
|---|---:|
| Casos executados | 14 |
| Casos aprovados | 14 |
| Casos reprovados | 0 |
| Casos ignorados | 0 |
| Casos instáveis (flaky) | 0 |
| Taxa de aprovação | 100% |
| Tempo total | 52,0 segundos |

A execução utilizou um único worker e o navegador Chromium.

### 4.1. ST01 — Cadastro de produtos pelo vendedor

**Objetivo:** verificar o comportamento do formulário de cadastro de produtos, contemplando a abertura do formulário, o preenchimento de campos obrigatórios, a validação do preço e o cadastro completo de um produto.

| Caso | Resultado esperado | Resultado obtido | Situação |
|---|---|---|---|
| CT01 | Abrir e fechar o formulário de cadastro corretamente. | O formulário foi aberto e os campos foram identificados. | Aprovado |
| CT02 | Impedir o cadastro sem nome do produto. | A ausência do nome foi identificada e o cadastro bloqueado. | Aprovado |
| CT03 | Impedir o cadastro sem categoria selecionada. | A ausência da categoria foi identificada e o cadastro bloqueado. | Aprovado |
| CT04 | Rejeitar preço igual a R$ 0,00. | O sistema apresentou a validação de preço maior que zero. | Aprovado |
| CT05 | Impedir o cadastro sem foto. | O preenchimento obrigatório da foto foi validado. | Aprovado |
| CT06 | Cadastrar produto com informações válidas e confirmar sua inclusão no catálogo. | O produto foi cadastrado com sucesso, incluindo foto, descrição, preço e data de oferta. | Aprovado |

**Resultado da suíte:** 6 casos aprovados.

No CT06, foi utilizado um produto de teste contendo nome único, tipo Comida, categoria Doces, preço de R$ 5,00, descrição de ingredientes, fotografia, data de oferta de 16/12/2026, turno Manhã e quantidade prevista de 10 unidades.

A execução registrou as seguintes respostas da API:

| Requisição | Resposta |
|---|---|
| `POST /produtos/upload-foto` | HTTP 201 |
| `POST /produtos` | HTTP 201 |
| `GET /produtos` | HTTP 200 |

Após essas operações, a aplicação apresentou a confirmação de cadastro e o produto foi identificado no catálogo.

### 4.2. ST02 — Vitrine e filtros

**Objetivo:** verificar a apresentação das ofertas e o funcionamento dos recursos de pesquisa e filtragem.

| Caso | Resultado esperado | Resultado obtido | Situação |
|---|---|---|---|
| CT07 | Exibir os filtros e os resultados correspondentes à data selecionada. | Os componentes e resultados foram identificados conforme as verificações automatizadas. | Aprovado |
| CT08 | Exibir o estado vazio ao pesquisar um produto inexistente. | O sistema apresentou o comportamento esperado para uma busca sem correspondência. | Aprovado |
| CT09 | Permitir limpar os filtros e restaurar o campo de busca. | A limpeza dos filtros foi executada corretamente. | Aprovado |

**Resultado da suíte:** 3 casos aprovados.

### 4.3. ST03 — Sacola de compras

**Objetivo:** verificar a alteração de quantidades, a remoção de produtos e a persistência dos itens na sacola.

| Caso | Resultado esperado | Resultado obtido | Situação |
|---|---|---|---|
| CT10 | Permitir aumentar a quantidade de um produto de 1 para 2 unidades. | A quantidade foi atualizada corretamente. | Aprovado |
| CT11 | Remover o último item e deixar a sacola vazia. | O produto foi removido e a sacola apresentou o estado vazio. | Aprovado |
| CT12 | Preservar os itens ao recarregar a página. | O conteúdo da sacola permaneceu após o recarregamento. | Aprovado |

**Resultado da suíte:** 3 casos aprovados.

### 4.4. ST04 — Validações do Meu perfil

**Objetivo:** verificar as validações aplicadas aos campos de alteração de senha.

| Caso | Resultado esperado | Resultado obtido | Situação |
|---|---|---|---|
| CT13 | Bloquear nova senha com 7 caracteres, inferior ao mínimo de 8. | O formulário rejeitou o valor informado. | Aprovado |
| CT14 | Rejeitar confirmação de senha diferente da nova senha. | A divergência entre as senhas foi identificada. | Aprovado |

**Resultado da suíte:** 2 casos aprovados.

Esses casos avaliaram as validações dos campos do perfil, sem realizar a alteração efetiva das credenciais e sem testar o processo de autenticação.

## 5. Falha identificada durante os testes

Durante as primeiras execuções, foi identificada uma falha no CT06, relacionado ao cadastro válido de produtos.

### 5.1. Identificação da ocorrência

**Código:** INC-01  
**Funcionalidade:** Cadastro de produtos  
**Caso relacionado:** CT06  
**Tipo:** Falha funcional na atualização do catálogo após o cadastro.

### 5.2. Descrição da falha

Inicialmente, a aplicação permitia preencher os campos obrigatórios, anexar a fotografia e enviar o cadastro do produto. Entretanto, após a conclusão da operação, o formulário apresentava a mensagem `Failed to fetch`, impedindo a exibição da confirmação de sucesso.

A investigação realizada com o Playwright e os registros do backend demonstrou que o produto era efetivamente cadastrado, mas ocorria uma falha na consulta utilizada para atualizar o catálogo.

### 5.3. Causa identificada

O frontend realizava a seguinte requisição:

`GET /produtos?vendedor_id=null`

O identificador do vendedor estava sendo encaminhado com valor nulo. Como o backend esperava um identificador UUID válido, a consulta resultava em erro HTTP 500, acompanhado da mensagem:

`invalid input syntax for type uuid: "null"`

O problema ocorria após a gravação do produto, fazendo com que o sistema interpretasse a falha de atualização do catálogo como uma falha no cadastro.

### 5.4. Correção implementada

Foi ajustada a lógica do frontend para recuperar e validar o identificador do vendedor antes de realizar a consulta ao catálogo.

Também foi separado o tratamento da operação de cadastro do tratamento da atualização da listagem, de modo que uma falha posterior de consulta não invalidasse indevidamente um produto já cadastrado.

### 5.5. Reteste

Após a correção, o CT06 foi executado novamente.

O Playwright confirmou o envio da fotografia, a criação do produto, a atualização do catálogo e a apresentação do resultado esperado.

O CT06 foi aprovado em 6,1 segundos na execução final.

**Situação da ocorrência:** Corrigida e validada por reteste automatizado.

## 6. Histórico das execuções

| Execução | Aprovados | Reprovados | Observação |
|---|---:|---:|---|
| Execução inicial | 13 | 1 | CT06 apresentou falha na atualização do catálogo. |
| Execução final — 16/12/2026 | 14 | 0 | Todos os casos aprovados após a correção. |

O histórico demonstra a utilização dos testes automatizados não apenas para validar funcionalidades, mas também para identificar, investigar e corrigir uma falha real da aplicação.

## 7. Evidências de execução

A execução dos testes foi realizada com o Playwright, que disponibiliza um relatório HTML com a situação individual de cada caso.

As evidências previstas para a entrega incluem:

- Relatório HTML da execução final dos 14 casos.
- Registro do terminal contendo o resultado `14 passed (52.0s)`.
- Captura de tela da execução final.
- Trace e captura da falha inicial do CT06.
- Registros das respostas HTTP e do reteste bem-sucedido.

Os relatórios podem ser consultados localmente utilizando:

`npx playwright show-report`

**Observação:** as evidências devem ser organizadas no repositório com atenção à proteção de credenciais, tokens e dados pessoais.

## 8. Análise dos resultados

Os resultados demonstram que as quatro funcionalidades selecionadas atenderam aos comportamentos esperados nos cenários automatizados executados.

Na suíte de cadastro de produtos, foram verificadas tanto condições inválidas quanto o fluxo completo de cadastro. A combinação dessas verificações permitiu identificar uma inconsistência que não estava relacionada ao preenchimento dos campos, mas à atualização do catálogo após a persistência dos dados.

Na vitrine, os testes confirmaram o funcionamento dos mecanismos de busca e filtragem nos cenários definidos. Na sacola, foram validadas a alteração de quantidades, a remoção de itens e a persistência após recarregamento. No perfil, foram verificadas as restrições de tamanho e confirmação da senha.

A taxa de aprovação de 100% corresponde aos 14 casos selecionados e executados no navegador Chromium, não representando uma garantia de ausência de defeitos em todas as funcionalidades do sistema.

## 9. Conclusão

A atividade possibilitou aplicar os conceitos de planejamento, especificação, automação e execução de testes de software ao Sistema de Cantina Solidária, utilizando a ferramenta Playwright.

Foram estruturadas quatro suítes, totalizando 14 casos de teste funcionais End-to-End, contemplando diferentes condições de utilização e validação da aplicação.

Durante a execução inicial, foi identificada uma falha na atualização do catálogo após o cadastro de produtos, posteriormente investigada e corrigida. O reteste permitiu confirmar o funcionamento adequado do cenário anteriormente reprovado.

Na execução final, todos os 14 casos foram aprovados, alcançando uma taxa de aprovação de 100%, com tempo total de 52,0 segundos.

Dessa forma, os testes contribuíram para a verificação dos requisitos selecionados, a identificação e correção de uma falha funcional e o aprimoramento da qualidade do sistema. Os resultados e as evidências produzidas constituem os registros da atividade de testes desenvolvida pela equipe.