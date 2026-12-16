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

# Guia de Execução Local

## 1. Pré-requisitos

* **Python** 3.11 ou superior;
* **Node.js** 18 ou superior (com `npm`);
* **Git**;
* Uma conta com projeto ativo no [Supabase](https://supabase.com/dashboard).

---

## 2. Clonar o Repositório

```bash
git clone [https://github.com/CaueAugustoSilva/SistemaDeCantinaSolidaria.git](https://github.com/CaueAugustoSilva/SistemaDeCantinaSolidaria.git)
cd SistemaDeCantinaSolidaria
```

---

## 3. Configurar o Banco de Dados e Storage no Supabase

1. Acesse o [painel do Supabase](https://supabase.com/dashboard) e abra o projeto da Cantina Solidária.
2. Vá em **SQL Editor → New query** e execute os scripts da pasta `database/` em ordem numérica (caso ainda não tenham sido executados):
   * `database/01_sprint_r1_schema.sql` (usuários, perfis de vendedor, produtos e ofertas por data);
   * `database/02_m3_pedidos.sql` (pedidos, itens de pedido e funções transacionais);
   * `database/03_m4_m6_pedidos.sql` (controle de status, atendimento e histórico);
   * Demais scripts de M5, M7 e M8 presentes em `database/` (pagamentos, vendas e regras/avisos).
3. No menu **Storage**, crie (ou verifique) o bucket público **`produtos-fotos`** para hospedagem das imagens dos produtos.
4. Para facilitar testes locais sem limite de envio de e-mail, acesse **Authentication → Providers → Email** e desative a opção **Confirm email**.

> **Atenção:** Se o banco já estiver configurado com as tabelas criadas, não execute novamente scripts de criação sobre dados existentes.

---

## 4. Configurar Variáveis de Ambiente (`.env`)

### 4.1. Back-end (`src/backend/.env`)

Crie o arquivo `src/backend/.env` utilizando as credenciais disponíveis no painel do Supabase em **Project Settings → API Keys**:

```dotenv
SUPABASE_URL=[https://seu-id.supabase.co](https://seu-id.supabase.co)
SUPABASE_SERVICE_ROLE_KEY=COLE_AQUI_SUA_CHAVE_SERVICE_ROLE
SUPABASE_ANON_KEY=COLE_AQUI_SUA_CHAVE_ANON
SUPABASE_KEY=COLE_AQUI_SUA_CHAVE_SERVICE_ROLE
```

* **`SUPABASE_URL`:** URL do projeto exibida em **Project Settings → Data API / API**.
* **`SUPABASE_SERVICE_ROLE_KEY`:** chave administrativa utilizada pelo back-end para operações privilegiadas e provisionamento de usuários.
* **`SUPABASE_ANON_KEY`:** chave pública utilizada pelos clientes isolados de autenticação de sessão (`sign_in_with_password` / `get_user`).
* **`SUPABASE_KEY`:** mantida para compatibilidade com módulos iniciais do projeto.

> **Segurança:** Nunca envie arquivos `.env` para o GitHub e **nunca** exponha a `service_role` no front-end ou em variáveis `VITE_*`.

### 4.2. Front-end (`src/frontend/.env` — Opcional)

Por padrão, o front-end aponta para `http://127.0.0.1:8000`. Caso precise apontar para outro endereço de API, crie `src/frontend/.env`:

```dotenv
VITE_API_BASE_URL=[http://127.0.0.1:8000](http://127.0.0.1:8000)
```

---

## 5. Instalar e Iniciar o Back-end (FastAPI)

Abra um terminal na raiz do repositório e execute conforme seu sistema operacional:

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

### Linux ou macOS

```bash
cd src/backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
pip install python-multipart
uvicorn app.main:app --reload
```

Após iniciar, verifique no navegador:
* **API Base:** `http://127.0.0.1:8000`
* **Documentação Interativa (Swagger UI):** `http://127.0.0.1:8000/docs`

---

## 6. Instalar e Iniciar o Front-end (React + Vite)

Abra um **segundo terminal** (mantendo o back-end ativo) a partir da raiz do repositório:

```bash
cd src/frontend
npm install
npm run dev
```

Acesse **`http://localhost:5173`** no navegador.

---

## 7. Testando Múltiplos Perfis Simultaneamente

A aplicação armazena a sessão da aba em `sessionStorage`, permitindo testar dois perfis ao mesmo tempo no mesmo navegador:

1. Abra uma **aba nova** (`http://localhost:5173`) e faça login como **Vendedor**.
2. Abra uma **segunda aba nova** (ou janela anônima) e faça login como **Comprador**.
3. Realize um pedido na aba do Comprador e acompanhe o aceite, preparo, entrega, pagamento e consolidação da venda na aba do Vendedor.

---

## 8. Diagnóstico de Erros Frequentes

| Sintoma | Causa Provável e Solução |
| :--- | :--- |
| `Failed to fetch` | Verifique se o FastAPI está rodando na porta `8000` e se `VITE_API_BASE_URL` está correto. |
| `401 Unauthorized` | Token ausente ou sessão expirada; faça login novamente. |
| `403 Forbidden` | Usuário tentando acessar rota não permitida ao seu `papel` (`comprador`, `vendedor`, `ambos`, `admin`) ou conta suspensa (`ativo = false`). |
| `ModuleNotFoundError` | Ambiente virtual (`venv`) não ativado ou dependências não instaladas em `src/backend`. |
| `permission denied` no Supabase | Verifique se `SUPABASE_SERVICE_ROLE_KEY` está preenchida corretamente no `src/backend/.env` e se as funções/tabelas SQL foram criadas. |

---

## 9. Resumo Rápido para Uso Diário

Depois de configurar o ambiente pela primeira vez:

1. **Terminal 1 (Back-end):**
   ```cmd
   cd src\backend
   venv\Scripts\activate
   uvicorn app.main:app --reload
   ```
2. **Terminal 2 (Front-end):**
   ```cmd
   cd src\frontend
   npm run dev
   ```
3. Acesse **`http://localhost:5173`**.

## Referências oficiais de configuração

- [Supabase — API keys](https://supabase.com/docs/guides/getting-started/api-keys)
- [Supabase — Migrating to publishable and secret API keys](https://supabase.com/docs/guides/getting-started/migrating-to-new-api-keys)
- [Supabase — JWT Signing Keys](https://supabase.com/docs/guides/auth/signing-keys)
