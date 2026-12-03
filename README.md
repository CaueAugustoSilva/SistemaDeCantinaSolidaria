# Sistema de Cantina Solidária — IFRJ

A **Cantina Solidária do IFRJ** é uma iniciativa que reúne ações de comercialização de alimentos e bebidas realizadas por integrantes da própria comunidade acadêmica, incluindo estudantes e servidores. Atualmente, essas atividades ocorrem sem apoio tecnológico sistematizado para divulgar produtos, registrar encomendas e controlar vendas. Isso dificulta que compradores saibam com antecedência o que estará disponível, em quais turnos e a quais preços, além de reduzir a previsibilidade da produção dos vendedores.

Este projeto propõe um **sistema web responsivo**, simples e intuitivo, para smartphones e navegadores. A aplicação funciona como vitrine digital e ferramenta de organização de encomendas com **retirada presencial no campus**, preservando o caráter solidário da iniciativa. Não realiza transferências bancárias automáticas nem entregas externas.

---

## Objetivos

### Objetivo geral

Desenvolver uma plataforma digital acessível para conectar compradores e vendedores vinculados ao IFRJ (estudantes, docentes, técnicos-administrativos e terceirizados autorizados), organizando o fluxo de oferta, encomenda e retirada de alimentos no campus.

### Objetivos específicos

- **Vitrine digital:** permitir que vendedores cadastrem cardápios e publiquem produtos por data, turno, categoria e características alimentares.
- **Pedidos e encomendas:** permitir pedidos para retirada e encomendas futuras, com acompanhamento de status.
- **Apoio ao vendedor:** aceitar ou recusar solicitações, controlar preparo, registrar entrega e futuramente registrar pagamentos ou sinais manualmente, incluindo informações de Pix.
- **Indicadores:** diferenciar pedido, pagamento e venda concluída, possibilitando relatórios de faturamento, produtos mais vendidos e transações.
- **Comunicação institucional:** disponibilizar informações, regras de participação e agenda de eventos/oficinas da Cantina Solidária.

---

## Equipe

- [@CaueAugustoSilva](https://github.com/CaueAugustoSilva) — Cauê Augusto Silva
- [@Marc3lin-facul](https://github.com/Marc3lin-facul) — Marcelo Oliveira
- [@GabrielPires90](https://github.com/GabrielPires90) — Gabriel Pires

---

## Tecnologias utilizadas

- **Frontend:** React, Vite e Tailwind CSS.
- **Backend:** Python e FastAPI.
- **Banco e autenticação:** Supabase (PostgreSQL, Supabase Auth e Storage).
- **Versionamento e gestão:** Git e GitHub.

## Organização geral do repositório

- `database/` — scripts SQL do banco de dados.
- `docs/` — documentação técnica e orientações de implementação.
- `modelos/` — diagramas e modelos de arquitetura e dados.
- `src/backend/` — API FastAPI.
- `src/frontend/` — aplicação React.
- `tests/` — testes e artefatos de validação.

## Links importantes

- [Documentação Técnica](https://github.com/CaueAugustoSilva/SistemaDeCantinaSolidaria/blob/main/docs/Documentacao_Tecnica_Cantina_Solidaria_IFRJ.md)
- [Wiki do projeto](https://github.com/CaueAugustoSilva/SistemaDeCantinaSolidaria/wiki)
- [Kanban](https://github.com/users/CaueAugustoSilva/projects/1)

---

# Guia completo de execução local

## 1. Pré-requisitos

Instale:

- Python **3.11 ou superior**;
- Node.js **18 ou superior**, com `npm` (prefira uma versão LTS atual);
- Git;
- Visual Studio Code (recomendado);
- uma conta com projeto ativo no [Supabase](https://supabase.com/dashboard).

No Supabase, o projeto deve ter as tabelas do esquema inicial e, para os módulos posteriores, as migrações SQL correspondentes. Para imagens de produtos, o Storage deve conter o bucket público **`produtos-fotos`**, conforme a configuração original do projeto.

## 2. Baixar o projeto

Abra o terminal e execute:

```bash
git clone https://github.com/CaueAugustoSilva/SistemaDeCantinaSolidaria.git
cd SistemaDeCantinaSolidaria
```

Se você já baixou e alterou o projeto no VS Code, **abra a pasta existente**. Não precisa clonar novamente nem substituir seu código.

## 3. Criar/configurar o projeto Supabase

1. Acesse **https://supabase.com/dashboard** e faça login.
2. Selecione o projeto usado pela Cantina Solidária (ou crie um novo em **New project**).
3. Abra **SQL Editor → New query**.
4. Em uma instalação nova, execute primeiro `database/01_sprint_r1_schema.sql`.
5. Depois execute `database/02_m3_pedidos.sql` para criar `pedidos`, `itens_pedido` e a função de criação de pedidos.
6. Se você já implementou as tarefas #23–#25 e criou `database/03_m4_m6_pedidos.sql`, execute também esse script para adicionar a função de alteração de status e seus índices.
7. No menu **Storage**, crie ou confira o bucket público `produtos-fotos`, conforme as regras do projeto.

**Atenção:** os scripts SQL não são executados automaticamente quando você inicia o React ou o FastAPI. Se o banco já foi configurado, **não recrie as tabelas** nem rode scripts incompatíveis com a versão atual sem verificar seu conteúdo.

## 4. Onde encontrar cada variável do arquivo `.env`

O arquivo de credenciais fica em **`src/backend/.env`**. Cada linha deve ter o formato `NOME=valor`, **sem colchetes, links Markdown ou aspas desnecessárias**.

### 4.1. `SUPABASE_URL` — endereço do projeto

1. No dashboard, selecione o projeto.
2. Clique em **Connect** (na parte superior), ou vá a **Project Settings → Data API / API**, dependendo da interface.
3. Procure **Project URL** (ou **API URL**).
4. Copie o endereço parecido com `https://seu-id.supabase.co`.
5. Cole depois de `SUPABASE_URL=`.

Exemplo:

```dotenv
SUPABASE_URL=https://seu-id.supabase.co
```

Isso **não é uma senha**: identifica qual projeto a aplicação deve acessar.

### 4.2. `SUPABASE_KEY` — chave legada de compatibilidade

O README antigo usava `SUPABASE_KEY` sem definir claramente o papel. No código **original M3**, essa variável era a chave usada para todas as operações. Na arquitetura de autenticação separada que foi proposta posteriormente, ela fica apenas por compatibilidade; o backend administrativo passa a usar `SUPABASE_SERVICE_ROLE_KEY`.

Se os seus arquivos ainda usam `os.getenv("SUPABASE_KEY")`, mantenha essa variável até concluir a migração. Para o **código M3 original**, a chamada protegida `criar_pedidos_m3` requer a chave legada **`service_role` no backend**, com autenticação prévia do comprador.

Local para obter chaves legadas:

1. **Project Settings → API Keys**.
2. Abra **Legacy API Keys** (ou **Legacy anon, service_role API keys**).
3. Ali aparecem `anon` e `service_role` (ambas costumam começar com `eyJ`).
4. Use o tipo exigido pela **versão do código que está executando**; não deduza o papel apenas pelo prefixo `eyJ`.

**Nunca coloque uma `service_role` no frontend, em variáveis `VITE_`, em screenshots ou no repositório público.**

### 4.3. `SUPABASE_SERVICE_ROLE_KEY` — chave administrativa do backend

**Esta variável foi adicionada na correção de autenticação proposta após o M3.** Ela é usada pelo `database.py` atualizado para criar um cliente administrativo separado das sessões dos usuários.

1. Entre no projeto Supabase.
2. Abra **Project Settings → API Keys → Legacy API Keys**.
3. Encontre a linha **`service_role`**.
4. Use o controle de revelar/copiar, se disponível.
5. Cole o valor em `SUPABASE_SERVICE_ROLE_KEY=` no **backend**.

```dotenv
SUPABASE_SERVICE_ROLE_KEY=COLE_AQUI_A_CHAVE_LEGADA_SERVICE_ROLE
```

**Importante em 2026:** o Supabase também disponibiliza chaves novas `sb_publishable_...` e `sb_secret_...`, encontradas em **Project Settings → API Keys → Publishable and secret API keys**. O nome `SUPABASE_SERVICE_ROLE_KEY` neste guia refere-se **especificamente à chave legada `service_role`** da versão de código discutida. Não troque por `sb_secret_...` sem adaptar/testar a integração e suas permissões. O Supabase recomenda migrar futuramente para as novas chaves; consulte a documentação oficial antes de fazer essa migração.

### 4.4. `SUPABASE_ANON_KEY` — chave pública para autenticação isolada (opcional na correção proposta)

1. Abra **Project Settings → API Keys → Legacy API Keys**.
2. Copie a chave **`anon`**, e **não** a `service_role`.
3. Cole em `SUPABASE_ANON_KEY=`.

```dotenv
SUPABASE_ANON_KEY=COLE_AQUI_A_CHAVE_LEGADA_ANON
```

O `database.py` atualizado proposto cria clientes temporários para login e validação. É preferível que eles usem esta chave de menor privilégio. Se a variável não estiver definida, aquela versão do código usa a chave de serviço como fallback; por segurança, **configure explicitamente a `anon`**.

> A chave pública não substitui a autenticação do usuário: o login devolve um token de sessão próprio, que o backend precisa validar.

### 4.5. `SUPABASE_JWT_SECRET` — segredo legado de assinatura JWT

1. Vá a **Project Settings → JWT Keys / JWT Signing Keys**.
2. Em projetos que ainda têm a configuração legada, procure **Legacy JWT Secret**.
3. Copie somente se seu código atual **realmente precisar desse segredo** para verificar tokens JWT localmente.

```dotenv
SUPABASE_JWT_SECRET=COLE_AQUI_SOMENTE_SE_NECESSARIO
```

**Na versão de autenticação proposta nesta conversa**, o FastAPI usa `cliente_auth.auth.get_user(token)` para validar a sessão junto ao Supabase. Portanto **`SUPABASE_JWT_SECRET` não é necessário para essa validação** e pode ser removido do `.env` se nenhum outro arquivo seu o utiliza. Não confunda JWT Secret com `anon`, `service_role` ou com o token do usuário. Em projetos com as novas chaves de assinatura assimétricas, a chave privada não pode ser copiada do painel; use o fluxo de verificação recomendado pelo Supabase.

### 4.6. Exemplo completo de `.env` para a autenticação separada

Em `src/backend/.env`:

```dotenv
SUPABASE_URL=https://seu-id.supabase.co
SUPABASE_KEY=COLE_AQUI_SUA_CHAVE_EXISTENTE_DE_COMPATIBILIDADE
SUPABASE_SERVICE_ROLE_KEY=COLE_AQUI_A_CHAVE_LEGADA_SERVICE_ROLE
SUPABASE_ANON_KEY=COLE_AQUI_A_CHAVE_LEGADA_ANON
# SUPABASE_JWT_SECRET=OPCIONAL_SE_O_SEU_CODIGO_AINDA_UTILIZAR
```

**Não use esses valores de exemplo literalmente.** O arquivo deve ficar somente no seu computador ou em um gerenciador seguro de segredos. Ele está coberto pela regra `.env` do `.gitignore` original; confirme com `git status` antes de publicar alterações.

### 4.7. Configuração opcional do frontend

No arquivo `src/frontend/.env`, se for necessário apontar o React para uma API local diferente, use:

```dotenv
VITE_API_BASE_URL=http://127.0.0.1:8000
```

O frontend da versão M3 enviada já tem esse endereço como fallback em `src/frontend/src/services/api.js`. **Nunca** use `VITE_SUPABASE_SERVICE_ROLE_KEY` ou exponha qualquer chave administrativa nas variáveis `VITE_`.

O `.env.example` do frontend também lista `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` para eventual integração pública direta com Supabase, mas o serviço `api.js` conferido nesta versão faz suas chamadas ao **FastAPI**. Você não precisa adicionar essas variáveis só para autenticar pelo backend.

## 5. Instalar e iniciar o backend (FastAPI)

Abra o terminal na raiz do projeto.

### Windows — Prompt de Comando (CMD)

```cmd
cd src\backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
pip install python-multipart
uvicorn app.main:app --reload
```

### Windows — PowerShell

```powershell
cd src/backend
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
pip install python-multipart
uvicorn app.main:app --reload
```

Se a execução de scripts estiver bloqueada no PowerShell, use o CMD em vez de modificar a política global do computador.

### Linux ou macOS

```bash
cd src/backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
pip install python-multipart
uvicorn app.main:app --reload
```

Depois, confira:

- API: **http://127.0.0.1:8000**
- Swagger: **http://127.0.0.1:8000/docs**

Deixe o terminal do backend aberto. Para encerrar, use `Ctrl + C`.

**Atenção:** se já existe uma pasta `venv` funcional, basta ativá-la; não é necessário recriá-la diariamente.

## 6. Instalar e iniciar o frontend (React/Vite)

Abra um **segundo terminal**, a partir da raiz do projeto:

```bash
cd src/frontend
npm install
npm run dev
```

Acesse **http://localhost:5173** ou o endereço indicado pelo Vite. Mantenha também esse terminal aberto. Não deixe a API desligada, pois páginas como sacola, pedidos recebidos e meus pedidos dependem dela.

## 7. Autenticação e sessões — orientação após a correção

A correção discutida para os conflitos de sessão exige que **todos os arquivos correspondentes estejam atualizados em conjunto**:

- `src/backend/app/database.py`: separa cliente administrativo e clientes temporários de autenticação;
- `src/backend/app/services/auth_service.py`: valida o token com um cliente temporário;
- `src/backend/app/controllers/usuario_controller.py`: usa cliente temporário para cadastro, login e renovação de sessão;
- `src/backend/app/models/usuario_model.py`: adiciona `refresh_token` à resposta;
- `src/frontend/src/services/api.js`: lê token do `sessionStorage` e tenta renovar sessão quando recebe `401`;
- `src/frontend/src/pages/AuthPage.jsx`: utiliza `salvarSessao(...)`;
- `src/frontend/src/App.jsx`: utiliza `obterToken()`, `limparSessao()` e o evento `cantina:sessao-expirada`.

**Esta seção documenta as alterações propostas na conversa, não afirma que todas estejam presentes no ZIP M3 original.** Se você ainda não aplicou essas mudanças, não configure as novas variáveis supondo que a versão antiga vá usá-las automaticamente.

Para testar duas contas:

1. Abra uma aba **nova** e entre como vendedor Cauê.
2. Abra outra aba nova (ou janela anônima) e entre como comprador Marcelo.
3. Verifique se cada sessão permanece com o respectivo usuário.
4. Faça um pedido com Marcelo e acompanhe o aceite/preparo pelo painel de Cauê.
5. Volte à aba de Marcelo e consulte `Meus pedidos`.

`sessionStorage` isola abas novas da mesma origem; abas duplicadas podem copiar o estado inicial, por isso abra abas novas para o teste. As rotas no FastAPI continuam responsáveis por autorizar cada usuário conforme seu papel e por restringir os pedidos à pessoa correta.

> Desativar **Confirm email** em **Authentication → Providers / Sign In** apenas deixa de exigir confirmação do endereço. Isso, por si só, não remove a autenticação nem concede permissões às tabelas SQL.

## 8. Módulos de pedidos e funcionalidades

### M3 — Banco, API e sacola (issues #20, #21 e #22)

- Criação das tabelas `pedidos` e `itens_pedido`;
- API `POST /pedidos`;
- Sacola com quantidades, subtotais, total, data de retirada e observações;
- Separação de pedidos por vendedor e aviso de que a reserva depende do aceite.

Consulte `docs/M3_IMPLEMENTACAO.md` para os testes e limites do módulo.

### M4 — Fila e atendimento do vendedor (issues #23 e #24)

Na versão do projeto **com as alterações M4 aplicadas**:

- `GET /pedidos/recebidos`: pedidos do vendedor autenticado;
- `PATCH /pedidos/{pedido_id}/status`: mudança de status segundo a máquina de estados;
- Painel de pedidos recebidos, com itens, contato do comprador e justificativa para recusa/cancelamento.

Fluxo principal: **Pendente → Aceito → Em Preparo → Pronto para Retirada → Entregue**. Recusa e cancelamento exigem justificativa nas situações permitidas pelas regras de negócio.

### M6 — Histórico do comprador (issue #25)

Na versão com as alterações M6 aplicadas:

- `GET /pedidos/meus`: histórico do comprador autenticado;
- Exibição do status, data de retirada, itens e preços históricos;
- Motivo de recusa ou cancelamento quando aplicável;
- Atualização periódica da tela, conforme implementação do frontend.

### Pix e pagamentos

O perfil comercial do vendedor admite cadastro de **chave Pix**, mas a apresentação dessa chave durante o fluxo do pedido e o registro manual do pagamento pertencem ao **M5**, se ainda não implementados. O sistema não transfere dinheiro nem comprova automaticamente um Pix.

## 9. Diagnóstico de erros frequentes

| Sintoma | O que verificar |
|---|---|
| `Failed to fetch` | API em execução, URL de `VITE_API_BASE_URL`, CORS e terminal do FastAPI. |
| `401 Unauthorized` | Token ausente, inválido ou expirado; autenticação e renovação de sessão. |
| `403 Forbidden` | Papel do usuário e regras de autorização (`comprador`, `vendedor`, `ambos`). |
| `500 Internal Server Error` | Últimas linhas do traceback do FastAPI e resposta da API. |
| `permission denied for function criar_pedidos_m3` | Papel usado pelo cliente de banco versus permissão `EXECUTE` da função; confirme o cliente administrativo correto. |
| `permission denied for table pedidos` | Papel real da conexão, privilégios da tabela e políticas RLS. Não aplique `GRANT` indiscriminadamente. |
| Pedido muda no vendedor mas não aparece no comprador | Confirme o `comprador_id` do pedido, o token da aba e `GET /pedidos/meus`. |
| `ModuleNotFoundError` | Ambiente virtual ativo e dependências instaladas na pasta `src/backend`. |

**Segurança:** o cliente administrativo ignora políticas RLS; por isso, os endpoints FastAPI devem **validar JWT, conferir papel e restringir acesso ao comprador/vendedor responsável antes de executar consultas e atualizações**. Não confie em IDs de usuário fornecidos pelo frontend. Para funções `SECURITY DEFINER`, revise cuidadosamente proprietário, privilégios e validações internas. Chave administrativa jamais pode ir para o React.

Se expôs alguma chave secreta em um print público, commit ou compartilhamento indevido, trate-a como comprometida e siga o procedimento oficial de rotação/migração de chaves do Supabase.

## 10. Resumo rápido para uso diário

Depois que as dependências e os `.env` já estiverem configurados:

**Terminal 1 — Backend (Windows CMD):**

```cmd
cd src\backend
venv\Scripts\activate
uvicorn app.main:app --reload
```

**Terminal 2 — Frontend:**

```cmd
cd src\frontend
npm run dev
```

Abra **http://localhost:5173** no navegador.

---

## Referências oficiais de configuração

- [Supabase — API keys](https://supabase.com/docs/guides/getting-started/api-keys)
- [Supabase — Migrating to publishable and secret API keys](https://supabase.com/docs/guides/getting-started/migrating-to-new-api-keys)
- [Supabase — JWT Signing Keys](https://supabase.com/docs/guides/auth/signing-keys)

> **Nota de versão:** este README combina o conteúdo do README original e das instruções de implementação M3 com as orientações de autenticação propostas na conversa para M4/M6. Ele **não substitui a aplicação dessas alterações no código**, nem certifica que todas foram testadas no seu ambiente local.
