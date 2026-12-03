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

## Consulta e atualização de pedidos

- `GET /pedidos/meus-pedidos` — clientes autenticados consultam somente os próprios pedidos.
- `GET /pedidos` — funcionários e administradores consultam todos os pedidos com nome e e-mail do cliente.
- Ambos aceitam `status`, `page` e `limit` como parâmetros; a página padrão é `1`, o limite padrão é `10` e o limite máximo é `100`. A resposta inclui `pedidos` e `paginacao`.
- `PATCH /pedidos/:id/status` — funcionários e administradores enviam somente `{"status":"pago"}` para atualizar o status.

As transições permitidas são `pendente → pago` ou `cancelado`, `pago → enviado` ou `cancelado` e `enviado → entregue`. Os status `entregue` e `cancelado` são finais. Transições inválidas retornam conflito e atualizações concorrentes não sobrescrevem o status mais recente.

## Executar o frontend

Em um terminal, inicie a API:

```bash
npm run dev
```

Em outro terminal, inicie o frontend:

```bash
cd frontend
npm install
npm run dev
```

O Vite encaminha as chamadas de `/api` para `http://localhost:3000` durante o
desenvolvimento. O frontend usa as rotas existentes da API; o catálogo exige
login. Para publicar o frontend, configure uma URL HTTPS acessível para a API e
permita a origem do frontend no CORS do servidor.
