import mongoose from "mongoose";
import Livro from "../models/livro.model.js";
import Pedido from "../models/pedido.model.js";
import { calcularCarrinhoService } from "./carrinho.service.js";
import NaoEncontrado from "../errors/NaoEncontrado.js";
import ErroConflito from "../errors/ErroConflito.js";
import { transicaoStatusPermitida } from "../utils/pedido.js";

export async function listarPedidosService({
    clienteId,
    status,
    page,
    limit,
    incluirCliente = false
}) {
    const filtros = {};

    if (clienteId) filtros.cliente = clienteId;
    if (status) filtros.status = status;

    const skip = (page - 1) * limit;
    const consultaPedidos = Pedido.find(filtros)
        .sort({ createdAt: -1, _id: -1 })
        .skip(skip)
        .limit(limit);
    if (incluirCliente) {
        consultaPedidos.populate('cliente', 'nome email');
    }

    const [pedidos, totalPedidos] = await Promise.all([
        consultaPedidos,
        Pedido.countDocuments(filtros)
    ]);

    return {
        pedidos,
        paginacao: {
            paginaAtual: page,
            itensPorPagina: limit,
            totalPedidos,
            totalPaginas: Math.ceil(totalPedidos / limit)
        }
    };
}

export async function atualizarStatusPedidoService(pedidoId, proximoStatus) {
    const pedidoAtual = await Pedido.findById(pedidoId).select('status');

    if (!pedidoAtual) {
        throw new NaoEncontrado('O pedido não foi encontrado.');
    }

    if (!transicaoStatusPermitida(pedidoAtual.status, proximoStatus)) {
        throw new ErroConflito(
            `Não é permitida a transição de ${pedidoAtual.status} para ${proximoStatus}.`
        );
    }

    const pedidoAtualizado = await Pedido.findOneAndUpdate(
        { _id: pedidoId, status: pedidoAtual.status },
        { $set: { status: proximoStatus } },
        { new: true, runValidators: true }
    );

    if (!pedidoAtualizado) {
        const pedidoExiste = await Pedido.exists({ _id: pedidoId });
        if (!pedidoExiste) {
            throw new NaoEncontrado('O pedido não foi encontrado.');
        }
        throw new ErroConflito('O pedido foi atualizado por outra operação. Consulte o status atual e tente novamente.');
    }

    return pedidoAtualizado;
}

export async function criarPedidoService(clienteId, items) {
    const session = await mongoose.startSession();

    try {
        let pedido;

        await session.withTransaction(async () => {
            const carrinho = await calcularCarrinhoService(items, session);

            if(!carrinho.valido) {
                const problemas = carrinho.itens.filter(item => !item.disponivel);

                const naoEncontrados = problemas.filter(item => item.problema === 'LIVRO_NAO_ENCONTRADO');

                if(naoEncontrados.length > 0) {
                    throw new NaoEncontrado('Um ou mais livros do pedido não foram encontrados.');
                }

                const semEstoque = problemas.map(item => item.titulo).join(', ');
                throw new ErroConflito(`Não há estoque suficiente para os seguintes livros: ${semEstoque}`);
            }

            for (const item of carrinho.itens) {
                const resultado = await Livro.updateOne(
                    {
                        _id: item.livroId,
                        estoque: { $gte: item.quantidade }
                    },
                    { $inc: { estoque: -item.quantidade } },
                    { session }
                );

                if (resultado.modifiedCount !== 1) {
                    const livroExiste = await Livro.exists({ _id: item.livroId }).session(session);

                    if (!livroExiste) {
                        throw new NaoEncontrado('Um ou mais livros do pedido não foram encontrados.');
                    }

                    throw new ErroConflito(`Não há estoque suficiente para o livro: ${item.titulo}`);
                }
            }

            const itensDoPedido = carrinho.itens.map(item => ({
                livro: item.livroId,
                titulo: item.titulo,
                quantidade: item.quantidade,
                precoUnitario: item.precoUnitario
            }));

            pedido = new Pedido({
                cliente: clienteId,
                itens: itensDoPedido,
                subtotal: carrinho.subtotal,
                total: carrinho.total
            });

            await pedido.save({ session });
        });

        return pedido;
    } finally {
        await session.endSession();
    }

}