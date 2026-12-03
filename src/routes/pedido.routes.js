import express from "express";
import { autenticar, autorizar } from '../middlewares/auth.middleware.js';
import {
    atualizarStatusPedidoController,
    criarPedidoController,
    listarMeusPedidosController,
    listarPedidosController
} from '../controllers/pedido.controllers.js';

const router = express.Router();

router.get('/pedidos/meus-pedidos', autenticar, autorizar('cliente'), listarMeusPedidosController);

router.get('/pedidos', autenticar, autorizar('funcionario', 'admin'), listarPedidosController);

router.patch(
    '/pedidos/:id/status',
    autenticar,
    autorizar('funcionario', 'admin'),
    atualizarStatusPedidoController
);

// POST /pedidos
router.post('/pedidos', autenticar, autorizar('cliente', 'funcionario', 'admin'), criarPedidoController);

export default router;