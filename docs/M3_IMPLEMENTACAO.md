# M3 — Pedidos, API e sacola/checkout

As funcionalidades anteriores, o layout e a paleta de cores foram preservados. Foram adicionados somente os arquivos e as conexões necessários às issues #20, #21 e #22.

## Instalação necessária no Supabase

1. Abra **Supabase → SQL Editor**, no projeto já utilizado pela Cantina Solidária.
2. Se ainda não executou o schema inicial, execute `database/01_sprint_r1_schema.sql`.
3. Execute integralmente `database/02_m3_pedidos.sql` **uma vez**. A função é recriável, e as tabelas/índices são criados se não existirem.
4. Configure `src/backend/.env` localmente com `SUPABASE_URL` e `SUPABASE_KEY`. Para que a API possa chamar a função protegida `criar_pedidos_m3`, use a **chave service_role exclusivamente no backend**. Jamais a coloque no frontend, no Git ou em um ZIP compartilhado. A API autentica o comprador via token Supabase antes de executar a função.
5. Inicie API e frontend conforme o `README.md` original.

> O script SQL **não é aplicado automaticamente** e não é possível confirmar a criação real das tabelas sem acesso ao seu projeto Supabase. Não inclui credenciais.

## Entregas

- **#20 DB:** `pedidos` e `itens_pedido` com FKs, valores monetários `NUMERIC(10,2)`, status inicial `Pendente`, histórico do preço, restrições e índices de `comprador_id`, `vendedor_id` e `status`.
- **#21 API:** `POST /pedidos` autenticado; recebe `data_retirada`, `faixa_horario`, `observacoes` e itens (`produto_id`, `quantidade`). A função SQL faz a validação e grava pedidos e itens atomicamente, separados por vendedor (RN01), com bloqueio de autocompra (RN12), verificação da disponibilidade/oferta da data (RN09) e encomendas futuras (RN10), preço capturado do catálogo (RN03) e subtotal/total (RN11).
- **#22 UI:** botão de inclusão da vitrine usa a sacola; link para sacola no cabeçalho; alteração de quantidades; remoção de itens; subtotais por vendedor; total consolidado; dados de retirada; observações; aviso sobre vários vendedores; aviso de que pedido pendente não reserva produto (RN02); tela de confirmação com IDs.

## Teste manual sugerido

1. Entre como comprador e adicione dois produtos do mesmo vendedor para a mesma data. Confira a quantidade e o total na sacola.
2. Adicione um produto de outro vendedor na mesma data: o aviso deve anunciar dois pedidos separados.
3. Confirme e verifique duas linhas na tabela `pedidos`, cada qual com `status='Pendente'` e seu `vendedor_id`, com itens correspondentes em `itens_pedido`.
4. Altere o preço do produto após o envio e confira se `preco_unitario_registrado` e `subtotal` continuam iguais.
5. Tente incluir produto próprio, esgotado, sem oferta na data ou sem `aceita_encomenda` numa data futura: a inclusão/envio deve ser bloqueada.
6. Envie quantidades não inteiras/zero ou produto repetido por API: a solicitação deve falhar sem inserir pedido parcial.

## Limites do escopo

Este módulo **não** implementa aceite, recusa, preparo, pagamentos, entrega ou histórico de pedidos; essas funcionalidades estão previstas para outros módulos na documentação. Os totais apresentados antes da confirmação são estimados e o servidor recalcula os valores reais no envio. A quantidade prevista da oferta é validada contra o pedido, mas não é consumida, pois a reserva depende do aceite do vendedor.
