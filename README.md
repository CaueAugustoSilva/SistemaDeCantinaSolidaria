# Sistema de Cantina Solidária - IFRJ

A **Cantina Solidária do IFRJ** é uma iniciativa que reúne ações de comercialização de alimentos e bebidas realizadas por integrantes da própria comunidade acadêmica, incluindo estudantes e servidores. Atualmente, essas atividades ocorrem sem um apoio tecnológico sistematizado para a divulgação de produtos, registro de encomendas e controle de vendas. Esse cenário gera dificuldades para os compradores — que não sabem antecipadamente o que estará disponível no campus, em quais turnos ou a quais preços — e reduz a previsibilidade de produção para os vendedores, podendo acarretar falta de produtos ou desperdícios.

Para solucionar esse problema, este projeto propõe o desenvolvimento de um **Sistema Web/App responsivo, simples e intuitivo**, projetado especialmente para uso em dispositivos móveis (smartphones) e diferentes navegadores. A aplicação atua como uma vitrine digital e um instrumento de organização comercial para retirada presencial no campus, respeitando o caráter solidário da iniciativa, sem intermediação financeira automatizada ou entregas externas.

---

## Objetivos

### Objetivo Geral
* Desenvolver uma plataforma digital acessível para conectar compradores e vendedores vinculados ao IFRJ (estudantes, docentes, técnicos-administrativos e terceirizados autorizados), organizando o fluxo de oferta, encomenda e retirada de alimentos no campus.

### Objetivos Específicos
* **Divulgação Organizada (Vitrine Digital):** Permitir que vendedores cadastrem seus cardápios e publiquem a disponibilidade de produtos filtrados por data, turno, categoria e características alimentares.
* **Gestão de Pedidos e Encomendas:** Viabilizar a realização de pedidos para retirada imediata ou encomendas para datas futuras, permitindo que o comprador acompanhe o status de sua solicitação no sistema.
* **Apoio Operacional ao Vendedor:** Fornecer um fluxo claro para aceite ou recusa de solicitações, controle de preparo, registro de entrega e gestão manual de pagamentos ou sinais, como via Pix informativo.
* **Controle Gerencial e Indicadores:** Separar os conceitos de *pedido*, *pagamento* e *venda concluída*, oferecendo relatórios simples de faturamento, itens mais vendidos e histórico de transações.
* **Comunicação Institucional:** Disponibilizar um espaço administrativo para publicação de regras de participação, orientações e agenda de eventos e oficinas da Cantina Solidária.

---

## Equipe

* [@CaueAugustoSilva](https://github.com/CaueAugustoSilva) - Cauê Augusto Silva
* [@Marc3lin-facul](https://github.com/Marc3lin-facul) - Marcelo Oliveira
* [@GabrielPires90](https://github.com/GabrielPires90) - Gabriel Pires

---

## Tecnologias usadas

* **Front-end:** React
* **Back-end:** Python 
* **Versionamento e Gestão:** Git e GitHub

---

## Organização geral do repositório

Os diretórios do projeto estão divididos da seguinte forma:

* `database/` — scripts e arquivos relacionados ao banco de dados.
* `docs/` — documentação técnica e demais documentos do projeto.
* `modelos/` — diagramas e modelos de arquitetura, classes e banco de dados.
* `src/` — códigos-fonte da aplicação.
* `tests/` — códigos e artefatos relacionados aos testes.

---

## Links importantes

* [Documentação Técnica](https://github.com/CaueAugustoSilva/SistemaDeCantinaSolidaria/blob/main/docs/Documentacao_Tecnica_Cantina_Solidaria_IFRJ.md)
* [Wiki do Projeto](https://github.com/CaueAugustoSilva/SistemaDeCantinaSolidaria/wiki)
* [Quadro de Acompanhamento (Kanban)](https://github.com/users/CaueAugustoSilva/projects/1)

# Guia de Execução Local — Cantina Solidária IFRJ

Este guia apresenta o passo a passo completo para configurar e executar localmente o back-end (FastAPI/Python) e o front-end (React/Vite) do **Sistema Cantina Solidária IFRJ**.

---

## 1. Pré-requisitos

Certifique-se de ter instalado na máquina:
* **Python** 3.11 ou superior
* **Node.js** 18 ou superior (acompanha o `npm`)
* **Git**
* Uma conta/projeto ativo no **Supabase** (com as tabelas criadas a partir de `database/01_sprint_r1_schema.sql` e o bucket público `produtos-fotos` no Storage)

---

## 2. Clonar o Repositório

Abra o terminal (CMD, PowerShell ou terminal integrado do VS Code) e execute:

```bash
git clone [https://github.com/CaueAugustoSilva/SistemaDeCantinaSolidaria.git](https://github.com/CaueAugustoSilva/SistemaDeCantinaSolidaria.git)
cd SistemaDeCantinaSolidaria
```

---

## 3. Configurar e Ligar o Back-end (API FastAPI)

Abra um terminal dedicado para o back-end e siga os passos:

### 3.1. Acessar a pasta e ativar o ambiente virtual (`venv`)
* **No Windows (CMD):**
  ```cmd
  cd src\backend
  python -m venv venv
  venv\Scripts\activate
  ```
* **No Windows (PowerShell):**
  ```powershell
  cd src\backend
  python -m venv venv
  .\venv\Scripts\Activate.ps1
  ```
* **No Linux / macOS:**
  ```bash
  cd src/backend
  python3 -m venv venv
  source venv/bin/activate
  ```

### 3.2. Instalar as dependências Python
Com o `(venv)` ativo no terminal:
```bash
pip install -r requirements.txt
pip install python-multipart
```

### 3.3. Configurar as variáveis de ambiente (`.env`)
Dentro de `src/backend`, crie um arquivo chamado `.env` (baseado no `.env.example`) e preencha com as chaves do painel do Supabase (**Project Settings → API**):

```env
SUPABASE_URL=[https://seu-projeto.supabase.co](https://seu-projeto.supabase.co)
SUPABASE_KEY=sua-chave-service-role-ou-anon-key
```

### 3.4. Iniciar o servidor da API
Ainda dentro de `src/backend` com o `(venv)` ativo:
```bash
uvicorn app.main:app --reload --timeout-graceful-shutdown 1
```

* **API rodando em:** `http://127.0.0.1:8000`
* **Documentação interativa (Swagger UI):** `http://127.0.0.1:8000/docs`

> *Dica:* Mantenha este terminal aberto enquanto estiver usando o sistema. Para encerrar o servidor no Windows, pressione `Ctrl + C` (ou `Ctrl + Break`).

---

## 4. Configurar e Ligar o Front-end (React + Vite + Tailwind)

Abra um **segundo terminal** (sem fechar o do back-end) na raiz do projeto e execute:

### 4.1. Acessar a pasta e instalar os pacotes Node
```bash
cd src/frontend
npm install
```

### 4.2. Iniciar o servidor de desenvolvimento
```bash
npm run dev
```

* **Aplicação Web rodando em:** `http://localhost:5173`

---

## 5. Resumo Rápido (Dia a Dia)

Sempre que for abrir o projeto novamente após já ter instalado as dependências:

1. **Terminal 1 (Back-end):**
   ```cmd
   cd src\backend
   venv\Scripts\activate
   uvicorn app.main:app --reload --timeout-graceful-shutdown 1
   ```
2. **Terminal 2 (Front-end):**
   ```cmd
   cd src\frontend
   npm run dev
   ```
3. Acesse **`http://localhost:5173`** no navegador.
