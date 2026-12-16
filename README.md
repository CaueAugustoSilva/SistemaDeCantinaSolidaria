# Sistema de Cantina Solidária — IFRJ

A **Cantina Solidária do IFRJ** é uma iniciativa que reúne ações de comercialização de alimentos e bebidas realizadas por integrantes da própria comunidade acadêmica do **Campus Niterói**, incluindo estudantes e servidores. Sem suporte tecnológico, a divulgação das ofertas, o registro de encomendas e o controle das vendas ocorrem de maneira informal, dificultando que compradores saibam com antecedência o que estará disponível e reduzindo a previsibilidade de produção dos vendedores.

Este projeto entrega um **sistema web responsivo (*mobile-first*)**, simples e intuitivo, para smartphones e navegadores desktop. A aplicação funciona como vitrine digital e ferramenta de organização de encomendas com **retirada presencial no campus**, preservando o caráter solidário da iniciativa (sem intermediação bancária automática nem serviço de entrega externa).

---

## Objetivos

### Objetivo geral

Disponibilizar uma plataforma digital acessível para conectar compradores e vendedores vinculados ao IFRJ (estudantes, docentes, técnicos-administrativos e terceirizados autorizados), organizando todo o ciclo de oferta, encomenda, atendimento, retirada e controle comercial no campus.

### Objetivos específicos

* **Vitrine digital (M2):** permitir que vendedores cadastrem cardápios e publiquem produtos por data, turno e categoria, com sinalização visual e bloqueio de itens esgotados.
* **Pedidos e encomendas (M3):** permitir pedidos para retirada no mesmo dia ou encomendas futuras, com cálculo automático de subtotais, separação de pedidos por vendedor e bloqueio de autocompra.
* **Atendimento e histórico (M4 e M6):** permitir que o vendedor aceite, recuse (com justificativa), acompanhe o preparo e confirme a entrega, enquanto o comprador acompanha o status e seu histórico completo.
* **Pagamentos, vendas e indicadores (M5 e M7):** diferenciar pedido, pagamento manual (pendente, parcial ou total, com exibição opcional de chave Pix) e venda consolidada, gerando resumo gerencial de pedidos e receita realizada.
* **Administração e comunicação institucional (M1 e M8):** gerenciar contas e perfis (Comprador, Vendedor, Ambos e Administrador Geral) e disponibilizar regras e orientações da Cantina Solidária.

---

## Equipe

* [@CaueAugustoSilva](https://github.com/CaueAugustoSilva) — Cauê Augusto Silva
* [@Marc3lin-facul](https://github.com/Marc3lin-facul) — Marcelo Oliveira
* [@GabrielPires90](https://github.com/GabrielPires90) — Gabriel Pires

---

## Tecnologias Utilizadas

* **Front-end (View):** React, Vite, Tailwind CSS v4 e React Router.
* **Back-end (Controller / Service / Model):** Python, FastAPI, Uvicorn e Pydantic.
* **Banco de dados, autenticação e storage:** Supabase (PostgreSQL, Supabase Auth e Storage).
* **Versionamento e gestão:** Git, GitHub, Wiki e GitHub Projects.

---

## Organização do Repositório

```text
SistemaDeCantinaSolidaria/
├── database/        # Scripts SQL de criação e migração do banco de dados
├── docs/            # Documentação técnica e especificação de requisitos
├── modelos/         # Diagramas C4, diagrama de classes e modelo lógico
├── src/
│   ├── backend/     # API REST em FastAPI
│   └── frontend/    # Aplicação SPA em React
└── tests/           # Testes e artefatos de validação
```

---

## Links Importantes

* [Documentação Técnica](https://github.com/CaueAugustoSilva/SistemaDeCantinaSolidaria/blob/main/docs/Documentacao_Tecnica_Cantina_Solidaria_IFRJ.md)
* [Especificação de Requisitos](https://github.com/CaueAugustoSilva/SistemaDeCantinaSolidaria/blob/main/docs/Especificacao_de_Requisitos.md)
* [Wiki do Projeto](https://github.com/CaueAugustoSilva/SistemaDeCantinaSolidaria/wiki)
* [Quadros Kanban (Projects)](https://github.com/CaueAugustoSilva/SistemaDeCantinaSolidaria/projects)

---

## Módulos Entregues no MVP (Sprints 1 a 4)

| Sprint | Módulos | Funcionalidades Implementadas |
| :--- | :--- | :--- |
| **Sprint 1** | **M1** | Cadastro institucional mínimo (`RNF09`), login JWT, papéis (`comprador`, `vendedor`, `ambos`, `admin`) e ativação posterior do perfil de vendedor (`RF01`, `RF14`, `RN12`). |
| **Sprint 2** | **M2** | CRUD de produtos com upload opcional de foto (`produtos-fotos`), agendamento de datas/turnos e Vitrine Digital filtrável por data, categoria e vendedor (`RF02`–`RF05`, `RN09`). |
| **Sprint 3** | **M3, M4, M6** | Sacola e criação de pedidos separados por vendedor (`RN01`), preservação de preço histórico (`RN03`), bloqueio de autocompra (`RN12`), fila de atendimento com máquina de estados (`RN08`) e histórico do comprador (`RF06`–`RF09`, `RF11`). |
| **Sprint 4** | **M5, M7, M8** | Registro manual de pagamentos (`RN07`), consolidação de venda após entrega (`RN04`), resumo gerencial de vendas e receita (`RF12`, `RN05`), regras da Cantina (`RF13`) e gestão administrativa de contas (`RF15`). |

---

# Guia Completo de Execução Local

## 1. Pré-requisitos

* **Python** 3.11 ou superior;
* **Node.js** 18 ou superior (com `npm`);
* **Git**;
* Visual Studio Code (recomendado);
* Uma conta com projeto ativo no [Supabase](https://supabase.com/dashboard).

---

## 2. Baixar o Projeto

Abra o terminal e execute:

```bash
git clone [https://github.com/CaueAugustoSilva/SistemaDeCantinaSolidaria.git](https://github.com/CaueAugustoSilva/SistemaDeCantinaSolidaria.git)
cd SistemaDeCantinaSolidaria
```

Se você já clonou o repositório anteriormente, apenas abra a pasta existente no VS Code.

---

## 3. Criar/Configurar o Projeto no Supabase

1. Acesse **https://supabase.com/dashboard** e faça login.
2. Selecione o projeto usado pela Cantina Solidária (ou crie um novo em **New project**).
3. Abra **SQL Editor → New query** e execute os scripts da pasta `database/` em ordem numérica (caso ainda não tenham sido aplicados):
   * `database/01_sprint_r1_schema.sql` (usuários, perfis de vendedor, produtos e ofertas por data);
   * `database/02_m3_pedidos.sql` (pedidos, itens de pedido e funções transacionais);
   * `database/03_m4_m6_pedidos.sql` (controle de status, atendimento e histórico);
   * Demais scripts de M5, M7 e M8 presentes em `database/` (pagamentos, vendas e regras/avisos).
4. No menu **Storage**, crie ou confira o bucket público **`produtos-fotos`** para hospedagem das imagens dos produtos.
5. Para facilitar testes locais sem limite de envio de e-mail, acesse **Authentication → Providers → Email** e desative a opção **Confirm email**.

> **Atenção:** Os scripts SQL não são executados automaticamente ao iniciar o React ou o FastAPI. Se o banco já estiver configurado com as tabelas criadas, **não recrie as tabelas** nem rode scripts novamente sobre dados existentes.

---

## 4. Onde Encontrar Cada Variável do Arquivo `.env`

O arquivo de credenciais do back-end deve ser criado em **`src/backend/.env`**. Cada linha deve seguir o formato `NOME=valor`, **sem colchetes, links Markdown ou aspas desnecessárias**.

### 4.1. `SUPABASE_URL` — endereço do projeto

1. No dashboard do Supabase, selecione o projeto.
2. Clique em **Connect** (na barra superior) ou acesse **Project Settings → Data API / API**.
3. Localize **Project URL** (ou **API URL**).
4. Copie o endereço no formato `https://seu-id.supabase.co` e cole após `SUPABASE_URL=`.

```dotenv
SUPABASE_URL=[https://seu-id.supabase.co](https://seu-id.supabase.co)
```

---

### 4.2. `SUPABASE_SERVICE_ROLE_KEY` — chave administrativa do back-end

Utilizada pelo `database.py` para criar o cliente administrativo separado das sessões dos usuários (provisionamento de contas e operações privilegiadas):

1. No projeto Supabase, abra **Project Settings → API Keys**.
2. Acesse a aba **Legacy API Keys** (ou **Legacy anon, service_role API keys**).
3. Localize a linha **`service_role`**, clique para revelar/copiar a chave (iniciada por `eyJ...`) e cole em `SUPABASE_SERVICE_ROLE_KEY=`.

```dotenv
SUPABASE_SERVICE_ROLE_KEY=COLE_AQUI_A_CHAVE_LEGADA_SERVICE_ROLE
```

> **Nota sobre chaves do Supabase:** O painel também exibe chaves no formato novo (`sb_publishable_...` e `sb_secret_...`) em **Publishable and secret API keys**. A variável `SUPABASE_SERVICE_ROLE_KEY` refere-se especificamente à chave legada `service_role`. **Nunca exponha a `service_role` no front-end (`VITE_*`), em capturas de tela ou em repositórios públicos.**

---

### 4.3. `SUPABASE_ANON_KEY` — chave pública para autenticação isolada

Utilizada pelos clientes temporários de autenticação de sessão (`sign_in_with_password` e `get_user`) com privilégio mínimo:

1. Abra **Project Settings → API Keys → Legacy API Keys**.
2. Copie a chave **`anon`** (e **não** a `service_role`).
3. Cole em `SUPABASE_ANON_KEY=`.

```dotenv
SUPABASE_ANON_KEY=COLE_AQUI_A_CHAVE_LEGADA_ANON
```

---

### 4.4. `SUPABASE_KEY` — chave de compatibilidade

Mantida no `.env` para compatibilidade com módulos iniciais do back-end que leem `os.getenv("SUPABASE_KEY")`. Preencha com a mesma chave **`service_role`** utilizada no back-end:

```dotenv
SUPABASE_KEY=COLE_AQUI_A_CHAVE_LEGADA_SERVICE_ROLE
```

---

### 4.5. `SUPABASE_JWT_SECRET` — segredo legado de assinatura JWT (opcional)

1. Caso algum módulo legado exija verificação local de assinatura, acesse **Project Settings → JWT Keys / JWT Signing Keys** e copie o **Legacy JWT Secret**.
2. Como o back-end valida sessões diretamente junto ao Supabase via `get_user(token)`, essa variável **não é obrigatória** e pode permanecer comentada.

---

### 4.6. Exemplo completo de `src/backend/.env`

```dotenv
SUPABASE_URL=[https://seu-id.supabase.co](https://seu-id.supabase.co)
SUPABASE_SERVICE_ROLE_KEY=COLE_AQUI_A_CHAVE_LEGADA_SERVICE_ROLE
SUPABASE_ANON_KEY=COLE_AQUI_A_CHAVE_LEGADA_ANON
SUPABASE_KEY=COLE_AQUI_A_CHAVE_LEGADA_SERVICE_ROLE
# SUPABASE_JWT_SECRET=OPCIONAL_SOMENTE_SE_NECESSARIO
```

> O arquivo `.env` já está protegido pelo `.gitignore`. Sempre confira com `git status` antes de realizar commits.

---

### 4.7. Configuração opcional do front-end (`src/frontend/.env`)

Por padrão, o front-end aponta para `http://127.0.0.1:8000` (definido como fallback em `src/frontend/src/services/api.js`). Caso utilize outra porta ou URL para a API, crie `src/frontend/.env`:

```dotenv
VITE_API_BASE_URL=[http://127.0.0.1:8000](http://127.0.0.1:8000)
```

> **Nunca** adicione `VITE_SUPABASE_SERVICE_ROLE_KEY` ou qualquer chave administrativa no front-end.

---

## 5. Instalar e Iniciar o Back-end (FastAPI)

Abra um terminal na raiz do projeto e execute conforme seu sistema operacional:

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
cd src\backend
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
pip install python-multipart
uvicorn app.main:app --reload
```

*(Caso a execução de scripts esteja bloqueada no PowerShell, utilize o Prompt de Comando/CMD ou rode diretamente `.\venv\Scripts\python.exe -m uvicorn app.main:app --reload`).*

### Linux ou macOS

```bash
cd src/backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
pip install python-multipart
uvicorn app.main:app --reload
```

Depois de iniciar, confira:
* **API Base:** `http://127.0.0.1:8000`
* **Documentação Interativa (Swagger UI):** `http://127.0.0.1:8000/docs`

Mantenha este terminal aberto enquanto utilizar o sistema (`Ctrl + C` encerra o servidor).

---

## 6. Instalar e Iniciar o Front-end (React + Vite)

Abra um **segundo terminal** (mantendo o back-end ativo) a partir da raiz do projeto:

```bash
cd src/frontend
npm install
npm run dev
```

Acesse **`http://localhost:5173`** no navegador.

---

## 7. Testando Múltiplos Perfis Simultaneamente

A aplicação armazena o token de sessão da aba em `sessionStorage`, permitindo testar dois perfis diferentes ao mesmo tempo no mesmo navegador:

1. Abra uma **aba nova** (`http://localhost:5173`) e entre com uma conta de **Vendedor**.
2. Abra uma **segunda aba nova** (ou janela anônima) e entre com uma conta de **Comprador**.
3. Faça um pedido na aba do Comprador e acompanhe o aceite, preparo, entrega, pagamento e consolidação da venda na aba do Vendedor.

---

## 8. Diagnóstico de Erros Frequentes

| Sintoma | O que verificar |
| :--- | :--- |
| `Failed to fetch` | Verifique se a API FastAPI está rodando na porta `8000` e se `VITE_API_BASE_URL` está correto. |
| `401 Unauthorized` | Token ausente, inválido ou expirado; faça login novamente. |
| `403 Forbidden` | Papel do usuário (`comprador`, `vendedor`, `ambos`, `admin`) sem permissão para a rota ou conta suspensa (`ativo = false`). |
| `500 Internal Server Error` | Verifique o traceback no terminal do FastAPI e se todas as migrações SQL de `database/` foram aplicadas. |
| `permission denied` no Supabase | Confirme se `SUPABASE_SERVICE_ROLE_KEY` está preenchida corretamente em `src/backend/.env` e se as tabelas/funções SQL existem. |
| `ModuleNotFoundError` | Ative o ambiente virtual (`venv`) e instale as dependências em `src/backend`. |

---

## 9. Resumo Rápido para Uso Diário

Depois que as dependências e os arquivos `.env` já estiverem configurados:

**Terminal 1 — Back-end (Windows CMD):**

```cmd
cd src\backend
venv\Scripts\activate
uvicorn app.main:app --reload
```

**Terminal 2 — Front-end:**

```cmd
cd src\frontend
npm run dev
```

Acesse **`http://localhost:5173`** no navegador.

---

## Referências Oficiais de Configuração

* [Supabase — API keys](https://supabase.com/docs/guides/getting-started/api-keys)
* [Supabase — Migrating to publishable and secret API keys](https://supabase.com/docs/guides/getting-started/migrating-to-new-api-keys)
* [Supabase — JWT Signing Keys](https://supabase.com/docs/guides/auth/signing-keys)
