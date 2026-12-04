import  criarFuncionarioService from '../service/funcionario.service.js';

export default async function criarFuncionarioController(req, res, next) {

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

// export async function listarFuncionariosController(req, res) {

// };

// export async function buscarFuncionarioController(req, res) {

// };

// export async function atualizarFuncionarioController(req, res) {

// }