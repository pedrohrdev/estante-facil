import express from 'express';
import { manipuladorDeErros } from './middlewares/manipuladorDeErros.js';

import livroRoutes from './routes/livro.routes.js';
import estoqueRoutes from './routes/estoque.routes.js';
import authRoutes from './routes/auth.routes.js';
import carrinhoRoutes from './routes/carrinho.routes.js';
import pedidoRoutes from './routes/pedido.routes.js';
import funcionarioRoutes from './routes/funcionario.routes.js';
import clienteRoutes from './routes/cliente.routes.js';

const app = express();

app.use(express.json());

app.use(livroRoutes);
app.use(estoqueRoutes);
app.use(authRoutes);
app.use(carrinhoRoutes);
app.use(pedidoRoutes);
app.use(funcionarioRoutes);
app.use(clienteRoutes);

app.use(manipuladorDeErros);

export default app;