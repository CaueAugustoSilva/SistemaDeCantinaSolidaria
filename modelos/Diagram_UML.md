O diagrama de classes representa as principais entidades de domínio do MVP, com seus atributos, associações e multiplicidades, e reflete a separação entre Produto, Pedido, Pagamento e Venda definida nas regras RN03 e RN04.

```mermaid
classDiagram
    direction LR

    class Usuario {
        +UUID id
        +String nome
        +String email
        +String vinculo
        +String campus
        +String telefone
        +String papel
        +Boolean ativo
    }

    class PerfilVendedor {
        +UUID id
        +String apresentacao
        +String turnosHabituais
        +String chavePix
    }

    class Produto {
        +UUID id
        +String nome
        +String descricao
        +String categoria
        +String tipo
        +Decimal precoUnitario
        +String urlFoto
        +Boolean disponivel
        +Boolean aceitaEncomenda
    }

    class OfertaData {
        +UUID id
        +Date dataDisponivel
        +String turno
        +Integer quantidadePrevista
    }

    class Pedido {
        +UUID id
        +Date dataRetirada
        +String status
        +Decimal valorTotal
        +aceitar()
        +avancarStatus()
        +cancelar()
    }

    class ItemPedido {
        +UUID id
        +Integer quantidade
        +Decimal precoUnitarioRegistrado
        +Decimal subtotal
    }

    class Pagamento {
        +UUID id
        +Decimal valorPago
        +String meioPagamento
        +String statusPagamento
    }

    class Venda {
        +UUID id
        +Decimal valorFinalRecebido
        +Decimal saldoRestante
        +String statusVenda
        +consolidar()
    }

    class MensagemPedido {
        +UUID id
        +String texto
        +DateTime criadoEm
    }

    class AvaliacaoPedido {
        +UUID id
        +Integer estrelas
        +String comentario
        +DateTime criadoEm
    }

    Usuario "1" --> "0..1" PerfilVendedor
    PerfilVendedor "1" --> "0..*" Produto
    Produto "1" *-- "0..*" OfertaData
    Usuario "1" --> "0..*" Pedido : comprador
    PerfilVendedor "1" --> "0..*" Pedido : vendedor
    Pedido "1" *-- "1..*" ItemPedido
    Produto "1" --> "0..*" ItemPedido
    Pedido "1" --> "0..*" Pagamento
    Pedido "1" --> "0..1" Venda
    Pedido "1" *-- "0..*" MensagemPedido
    Pedido "1" *-- "0..2" AvaliacaoPedido
    Usuario "1" --> "0..*" MensagemPedido
    Usuario "1" --> "0..*" AvaliacaoPedido
```


O atributo `papel` (Usuario) indica se a conta é de Comprador, de Vendedor, de ambos ou de Administrador Geral, e o atributo `status` (Pedido) assume as situações definidas na RN08. Os atributos `turno` e `quantidadePrevista` (OfertaData), `chavePix` (PerfilVendedor) e `urlComprovante` (Pagamento) são opcionais no MVP.

---
