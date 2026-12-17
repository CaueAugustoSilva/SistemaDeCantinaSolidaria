O modelo lógico atualizado representa as entidades relacionais do PostgreSQL (Supabase), incluindo a referência aos usuários do Supabase Auth, bem como as tabelas de mensagens e avaliações de pedidos. As associações foram expressas por chaves estrangeiras, e o quadro após a figura lista os atributos e as chaves de cada entidade representada.

```mermaid
erDiagram
    AUTH_USERS ||--o| USUARIOS : autentica
    USUARIOS ||--o| PERFIS_VENDEDOR : possui
    PERFIS_VENDEDOR ||--o{ PRODUTOS : cadastra
    PRODUTOS ||--o{ OFERTAS_DATA : possui

    USUARIOS ||--o{ PEDIDOS : realiza
    PERFIS_VENDEDOR ||--o{ PEDIDOS : recebe
    PEDIDOS ||--|{ ITENS_PEDIDO : contem
    PRODUTOS ||--o{ ITENS_PEDIDO : compoe

    PEDIDOS ||--o{ PAGAMENTOS : registra
    PEDIDOS ||--o| VENDAS : consolida

    PEDIDOS ||--o{ MENSAGENS_PEDIDO : possui
    USUARIOS ||--o{ MENSAGENS_PEDIDO : envia

    PEDIDOS ||--o{ AVALIACOES_PEDIDO : possui
    USUARIOS ||--o{ AVALIACOES_PEDIDO : escreve
    USUARIOS ||--o{ AVALIACOES_PEDIDO : recebe

    AUTH_USERS {
        uuid id PK
    }

    USUARIOS {
        uuid id PK,FK
        string nome
        string email UK
        string vinculo
        string campus
        string telefone
        string papel
        boolean ativo
        timestamptz criado_em
    }

    PERFIS_VENDEDOR {
        uuid id PK
        uuid usuario_id FK,UK
        text apresentacao
        string turnos_habituais
        string chave_pix
    }

    PRODUTOS {
        uuid id PK
        uuid vendedor_id FK
        string nome
        text descricao
        string tipo
        string categoria
        decimal preco_unitario
        text url_foto
        boolean disponivel
        boolean aceita_encomenda
        boolean ativo
    }

    OFERTAS_DATA {
        uuid id PK
        uuid produto_id FK
        date data_disponivel
        string turno
        int quantidade_prevista
    }

    PEDIDOS {
        uuid id PK
        uuid comprador_id FK
        uuid vendedor_id FK
        timestamptz data_solicitacao
        date data_retirada
        string faixa_horario
        string status
        text observacoes
        text motivo_cancelamento
        timestamptz data_entrega
        decimal valor_total
    }

    ITENS_PEDIDO {
        uuid id PK
        uuid pedido_id FK
        uuid produto_id FK
        int quantidade
        decimal preco_unitario_registrado
        decimal subtotal
    }

    PAGAMENTOS {
        uuid id PK
        uuid pedido_id FK
        decimal valor_pago
        timestamptz data_pagamento
        string meio_pagamento
        string status_pagamento
        text url_comprovante
    }

    VENDAS {
        uuid id PK
        uuid pedido_id FK,UK
        timestamptz data_consolidacao
        decimal valor_final_recebido
        decimal saldo_restante
        string status_venda
    }

    MENSAGENS_PEDIDO {
        uuid id PK
        uuid pedido_id FK
        uuid remetente_id FK
        text texto
        timestamptz criado_em
    }

    AVALIACOES_PEDIDO {
        uuid id PK
        uuid pedido_id FK
        uuid autor_id FK
        uuid destinatario_id FK
        int estrelas
        text comentario
        timestamptz criado_em
        timestamptz atualizado_em
    }
```
#### Restrições de domínio, unicidade e desempenho implementadas (Sprints 1 e 2)

* **Domínios controlados em `USUARIOS`:** `vinculo` aceita exclusivamente `'estudante'`, `'docente'`, `'tecnico_administrativo'` ou `'terceirizado'`; `papel` aceita `'comprador'`, `'vendedor'`, `'ambos'` ou `'admin'` (com bloqueio de autocadastro para `'admin'` na camada de API).
* **Unicidade de oferta por turno (`OFERTAS_DATA`):** restrição composta `UNIQUE (produto_id, data_disponivel, turno)` evitando duplicidade de agendamento no mesmo dia e turno.
* **Indexação para desempenho (`RNF03`):** criação dos índices `idx_produtos_vendedor_ativo`, `idx_ofertas_data_disponivel` e `idx_ofertas_produto_id` para consultas em lote da vitrine sem gargalos *N+1*.


| Tabela | Atributos e chaves |
| :--- | :--- |
| **AUTH_USERS** (Supabase Auth) | `id` [PK] — entidade de autenticação gerenciada pelo Supabase |
| **USUARIOS** | `id` [PK, FK → AUTH_USERS.id], `nome`, `email` [UNIQUE], `vinculo`, `campus`, `telefone`, `papel`, `ativo`, `criado_em` |
| **PERFIS_VENDEDOR** | `id` [PK], `usuario_id` [FK → USUARIOS.id, UNIQUE], `apresentacao`, `turnos_habituais`, `chave_pix` |
| **PRODUTOS** | `id` [PK], `vendedor_id` [FK → PERFIS_VENDEDOR.id], `nome`, `descricao`, `tipo`, `categoria`, `preco_unitario`, `url_foto`, `disponivel`, `aceita_encomenda`, `ativo` |
| **OFERTAS_DATA** | `id` [PK], `produto_id` [FK → PRODUTOS.id], `data_disponivel`, `turno`, `quantidade_prevista` |
| **PEDIDOS** | `id` [PK], `comprador_id` [FK → USUARIOS.id], `vendedor_id` [FK → PERFIS_VENDEDOR.id], `data_solicitacao`, `data_retirada`, `faixa_horario`, `status`, `observacoes`, `motivo_cancelamento`, `data_entrega`, `valor_total` |
| **ITENS_PEDIDO** | `id` [PK], `pedido_id` [FK → PEDIDOS.id], `produto_id` [FK → PRODUTOS.id], `quantidade`, `preco_unitario_registrado`, `subtotal` |
| **PAGAMENTOS** | `id` [PK], `pedido_id` [FK → PEDIDOS.id], `valor_pago`, `data_pagamento`, `meio_pagamento`, `status_pagamento`, `url_comprovante` |
| **VENDAS** | `id` [PK], `pedido_id` [FK → PEDIDOS.id, UNIQUE], `data_consolidacao`, `valor_final_recebido`, `saldo_restante`, `status_venda` |
| **MENSAGENS_PEDIDO** | `id` [PK], `pedido_id` [FK → PEDIDOS.id], `remetente_id` [FK → USUARIOS.id], `texto`, `criado_em` |
| **AVALIACOES_PEDIDO** | `id` [PK], `pedido_id` [FK → PEDIDOS.id], `autor_id` [FK → USUARIOS.id], `destinatario_id` [FK → USUARIOS.id], `estrelas`, `comentario`, `criado_em`, `atualizado_em` |
