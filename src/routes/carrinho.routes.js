import express from 'express';

import { autenticar, autorizar } from '../middlewares/auth.middleware.js';
import { calcularCarrinhoController } from '../controllers/carrinho.controllers.js';

const router = express.Router();

router.post('/carrinho/calcular', autenticar, autorizar('cliente', 'funcionario', 'admin'), calcularCarrinhoController);

export default router;