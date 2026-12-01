import express from "express";
import { autenticar, autorizar } from '../middlewares/auth.middleware.js';
import { criarPedidoController } from '../controllers/pedido.controllers.js';

const router = express.Router();

// POST /pedidos
router.post('/pedidos', autenticar, autorizar('cliente', 'funcionario', 'admin'), criarPedidoController);

export default router;