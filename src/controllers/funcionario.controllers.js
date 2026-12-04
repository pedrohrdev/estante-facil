import { criarFuncionarioService, listarFuncionariosService } from '../service/funcionario.service.js';

export async function criarFuncionarioController(req, res, next) {

    try {

        const { nome, email, senha, perfil } = req.body;
        
        const funcionario = await criarFuncionarioService({ nome, email, senha, perfil });

        return res.status(201).json({
            message: `O funcionário ${funcionario.nome} foi criado com sucesso!`,
            funcionario
        });

    } catch(erro) {
        next(erro)
    }


};

export async function listarFuncionariosController(req, res, next) {

    try {

        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const sortBy = req.query.sortBy || 'nome';
        const order = req.query.order === 'desc' ? -1 : 1;

        const skip = (page - 1) * limit;
        const ordenacao = { [sortBy]: order };

        const { message, funcionarios, paginação } = await listarFuncionariosService({ skip, limit, ordenacao });

        return res.status(200).json({
            message,
            funcionarios,
            paginação
        });

    } catch(erro) {
        next(erro)
    }

};

// export async function buscarFuncionarioController(req, res) {

// };

// export async function atualizarFuncionarioController(req, res) {

// }