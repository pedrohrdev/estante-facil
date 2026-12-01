import Pedido from "../models/pedido.model.js";
import { calcularCarrinhoService } from "./carrinho.service.js";
import NaoEncontrado from "../errors/NaoEncontrado.js";
import ErroConflito from "../errors/ErroConflito.js";

export async function criarPedidoService(clienteId, items) {

    const carrinho = await calcularCarrinhoService(items);

    if(!carrinho.valido) {

        const problemas = carrinho.itens.filter(item => !item.disponivel);

        const naoEncontrados = problemas.filter(item => item.problema === 'LIVRO_NAO_ENCONTRADO');

        if(naoEncontrados.length > 0) {
            throw new NaoEncontrado('Um ou mais livros do pedido não foram encontrados.');
        };

        const semEstoque = problemas.map(item => item.titulo).join(', ');

        throw new ErroConflito(`Não há estoque suficiente para os seguintes livros: ${semEstoque}`);

    };

    const itensDoPedido = carrinho.itens.map(item => ({
        livro: item.livroId,
        titulo: item.titulo,
        quantidade: item.quantidade,
        precoUnitario: item.precoUnitario
    }));

    const pedido = new Pedido({
        cliente: clienteId,
        itens: itensDoPedido,
        subtotal: carrinho.subtotal,
        total: carrinho.total
    });

    await pedido.save();

    return pedido;

}