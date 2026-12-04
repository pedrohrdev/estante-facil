import { listarClientesService,
    buscarClientePorIdService,
    atualizarClienteService,
    atualizarStatusClienteService
} from '../service/cliente.service.js';

export async function listarClientesController(req, res, next) {

    try {

        const resultado = await listarClientesService(req.query);

        return res.status(200).json(resultado);

    } catch(erro) {
        next(erro);
    }

};

export async function buscarClientePorIdController(req, res, next) {
    try {
        const cliente = await buscarClientePorIdService(req.params.id);
        return res.status(200).json({ cliente });
    } catch(erro) {
        next(erro);
    }
};

export async function atualizarClienteController(req, res, next) {

    try {

        const clienteAtualizado = await atualizarClienteService(req.params.id, req.body);

        return res.status(200).json({
            message: `Dados de ${clienteAtualizado.nome} atualizados com sucesso.`,
            cliente: clienteAtualizado
        });

    } catch(erro) {
        next(erro);
    }

};

export async function atualizarStatusClienteController(req, res, next) {

    try {

        const { ativo } = req.body;
        const clienteAtualizado = await atualizarStatusClienteService(req.params.id, ativo);

        return res.status(200).json({
            message: `A conta do cliente foi ${ativo ? 'ativada' : 'desativada'} com sucesso.`,
            cliente: clienteAtualizado
        });

    } catch(erro) {
        next(erro);
    }

}