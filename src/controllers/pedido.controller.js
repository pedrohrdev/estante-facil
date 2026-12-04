import {
    atualizarStatusPedidoService,
    criarPedidoService,
    listarPedidosService
} from '../service/pedido.service.js';
import RequisicaoIncorreta from '../errors/RequisicaoIncorreta.js';
import { STATUS_PEDIDO } from '../utils/pedido.js';

const REGEX_OBJECT_ID = /^[a-f\d]{24}$/i;
const LIMITE_MAXIMO_PAGINA = 100;

function lerInteiroPositivo(valor, padrao, campo) {
    if (valor === undefined) return padrao;

    if (typeof valor !== 'string' || !/^\d+$/.test(valor)) {
        throw new RequisicaoIncorreta(`O parâmetro ${campo} deve ser um número inteiro positivo.`);
    }

    const numero = Number(valor);
    if (!Number.isSafeInteger(numero) || numero < 1) {
        throw new RequisicaoIncorreta(`O parâmetro ${campo} deve ser um número inteiro positivo.`);
    }

    return numero;
}

function lerFiltrosListagem(query) {
    const page = lerInteiroPositivo(query.page, 1, 'page');
    const limit = Math.min(
        lerInteiroPositivo(query.limit, 10, 'limit'),
        LIMITE_MAXIMO_PAGINA
    );
    if (!Number.isSafeInteger((page - 1) * limit)) {
        throw new RequisicaoIncorreta('O parâmetro page é muito grande.');
    }

    let status;
    if (query.status !== undefined) {
        if (typeof query.status !== 'string') {
            throw new RequisicaoIncorreta('O parâmetro status deve ser um único status válido.');
        }

        status = query.status.trim();
        if (status && !STATUS_PEDIDO.includes(status)) {
            throw new RequisicaoIncorreta(`Status inválido. Os status válidos são: ${STATUS_PEDIDO.join(', ')}.`);
        }
    }

    return { page, limit, status: status || undefined };
}

async function responderListagem(req, res, next, options) {
    try {
        const filtros = lerFiltrosListagem(req.query);
        const resultado = await listarPedidosService({ ...filtros, ...options });

        return res.status(200).json({
            message: 'Pedidos listados com sucesso!',
            ...resultado
        });
    } catch (erro) {
        return next(erro);
    }
}

export function listarMeusPedidosController(req, res, next) {
    return responderListagem(req, res, next, { clienteId: req.user.id });
}

export function listarPedidosController(req, res, next) {
    return responderListagem(req, res, next, { incluirCliente: true });
}

export async function atualizarStatusPedidoController(req, res, next) {
    try {
        const { id } = req.params;
        const corpo = req.body;

        if (!REGEX_OBJECT_ID.test(id)) {
            throw new RequisicaoIncorreta('O id do pedido é inválido.');
        }

        if (
            typeof corpo !== 'object' ||
            corpo === null ||
            Array.isArray(corpo) ||
            Object.keys(corpo).length !== 1 ||
            !Object.hasOwn(corpo, 'status')
        ) {
            throw new RequisicaoIncorreta('Envie somente o campo status para atualizar o pedido.');
        }

        if (typeof corpo.status !== 'string' || !STATUS_PEDIDO.includes(corpo.status)) {
            throw new RequisicaoIncorreta(`Status inválido. Os status válidos são: ${STATUS_PEDIDO.join(', ')}.`);
        }

        const pedido = await atualizarStatusPedidoService(id, corpo.status);

        return res.status(200).json({
            message: 'Status do pedido atualizado com sucesso!',
            pedido
        });
    } catch (erro) {
        return next(erro);
    }
}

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

        const pedidoCriado = await criarPedidoService(clientId, items);
        
        res.status(201).json(pedidoCriado);

    } catch(erro) {
        next(erro);
    }

}