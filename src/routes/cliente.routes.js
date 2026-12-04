import express from 'express';
import { autenticar, autorizar } from '../middlewares/auth.middleware.js';
import { listarClientesController,
    buscarClientePorIdController,
    atualizarClienteController,
    atualizarStatusClienteController
} from '../controllers/cliente.controller.js';

const router = express.Router();

router.get('/clientes', autenticar, autorizar('admin', 'dono'), listarClientesController);
router.get('/clientes/:id', autenticar, autorizar('admin', 'dono'), buscarClientePorIdController);
router.patch('/clientes/:id', autenticar, autorizar('admin', 'dono'), atualizarClienteController);
router.patch('/clientes/:id/ativo', autenticar, autorizar('admin', 'dono'), atualizarStatusClienteController);

export default router;