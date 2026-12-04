// Rotas para o gerenciamento de usuarios
import express from 'express';

import { autenticar, autorizar } from '../middlewares/auth.middleware.js';
import { criarFuncionarioController, listarFuncionariosController, atualizarFuncionarioController, deletarFuncionarioController } from '../controllers/funcionario.controllers.js';

const router = express.Router();

router.post('/funcionarios', autenticar, autorizar('admin', 'dono'), criarFuncionarioController);
router.get('/funcionarios', autenticar, autorizar('admin', 'dono'), listarFuncionariosController);
router.put('/funcionarios/:id', autenticar, autorizar('admin', 'dono'), atualizarFuncionarioController);
router.delete('/funcionarios/:id', autenticar, autorizar('admin', 'dono'), deletarFuncionarioController);

export default router;