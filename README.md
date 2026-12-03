# estante-facil

## Pedidos e estoque

A criação de um pedido valida todos os livros e suas quantidades e, em seguida,
baixa o estoque e grava o pedido em uma única transação MongoDB. Se algum livro
não existir, não houver estoque suficiente ou qualquer gravação falhar, a
transação é abortada e nenhuma baixa parcial nem pedido é mantido.

Como transações multi-documento do MongoDB exigem um replica set ou um cluster
sharded, `DB_CONNECTION_STRING` deve apontar para uma dessas configurações.
Uma instância standalone não suporta esse fluxo; a API não faz baixa sem
transação como alternativa.
