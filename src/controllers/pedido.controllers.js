import { criarPedidoService } from '../service/pedido.service.js';
import  RequisicaoIncorreta from '../errors/RequisicaoIncorreta.js';

const REGEX_OBJECT_ID = /^[a-f\d]{24}$/i;

export async function criarPedidoController(req, res, next) {

    try {

        const { items } = req.body;

        if(!Array.isArray(items) || items.length === 0) {
            throw new RequisicaoIncorreta('O pedido deve conter pelo menos um item.');
        };

        for(const item of items) {

            const livroIdValido = typeof item.livroId === 'string' && REGEX_OBJECT_ID.test(item.livroId);
            const quantidadeValida = Number.isInteger(item.quantidade) && item.quantidade >= 1 && item.quantidade <= 99;

            if(!livroIdValido || !quantidadeValida) {
                throw new RequisicaoIncorreta('Cada item do pedido deve conter um livroId válido e uma quantidade entre 1 e 99.');
            }

        };

        const clientId = req.user.id;

        const pedidoCriado = await criarPedidoService( clientId, items );
        
        res.status(201).json(pedidoCriado);

    } catch(erro) {
        next(erro);
    }

}