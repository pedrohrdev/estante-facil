// Rotas para o gerenciamento de usuarios
import express from 'express';

import { autenticar, autorizar } from '../middlewares/auth.middleware.js';
import criarFuncionarioController from '../controllers/funcionario.controllers.js';

const router = express.Router();

router.post('/funcionarios', autenticar, autorizar('admin', 'dono'), criarFuncionarioController);

/* 
router.get('/', listarFuncionariosController);
router.get('/:id', buscarFuncionarioController);
router.patch('/:id', atualizarFuncionarioController);
*/



export default router;