import { criarFuncionarioService, listarFuncionariosService, atualizarFuncionarioService, deletarFuncionarioService } from '../service/funcionario.service.js';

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

export async function atualizarFuncionarioController(req, res, next) {

    try {

        const { id } = req.params;
        const { nome, email, senha } = req.body;

        const funcionarioAtualizado = await atualizarFuncionarioService(id, { nome, email, senha});

        return res.status(200).json(
            {
                message: `O funcionário ${funcionarioAtualizado.nome} foi atualizado com sucesso!`,
                funcionario: funcionarioAtualizado
            }
        )

    } catch(erro) {
        next(erro)
    }

};

export async function deletarFuncionarioController(req, res, next) {

    try {

        const { id } = req.params;

        await deletarFuncionarioService(id);

        return res.status(200).json(
            {
                message: `O funcionário foi deletado com sucesso!`
            }
        )

    } catch(erro) {
        next(erro)
    }

};