import { calcularCarrinhoService } from '../service/carrinho.service.js';
import RequisicaoIncorreta from '../errors/RequisicaoIncorreta.js';

const REGEX_OBJECT_ID = /^[a-f\d]{24}$/i;

export async function calcularCarrinhoController(req, res, next) {

    try {
        const { items } = req.body;

        // Se o carrinho vier vazio
        if(!Array.isArray(items) || items.length === 0) {
            throw new RequisicaoIncorreta('O carrinho está vazio.');
        }

        for(const item of items) {

            const livroIdValido = typeof item.livroId === 'string' && REGEX_OBJECT_ID.test(item.livroId);
            const quantidadeValida = Number.isInteger(item.quantidade) && item.quantidade >= 1 && item.quantidade <= 99;

            if(!livroIdValido || !quantidadeValida) {
                throw new RequisicaoIncorreta('Cada item precisa do id e quantidade');
            }

        }

        const resultado = await calcularCarrinhoService(items);

        return res.status(200).json(resultado);

    } catch(erro) {
        next(erro)
    }

}