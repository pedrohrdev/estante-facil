import Livro from '../models/livro.model.js';

function precoParaCentavos(preco) {
    return Math.round(parseFloat(preco.toString()) * 100);
}

export async function calcularCarrinhoService(items, session) {

    // Junta livros repetidos somando as quantidades
    const mapa = new Map();
    for(const item of items) {

        const id = item.livroId.toLowerCase();
        const atual = mapa.get(id) || 0;
        mapa.set(id, atual + item.quantidade);

    };

    // Busca todos os livros de uma vez só
    const consultaLivros = Livro.find(
        { _id: { $in: [...mapa.keys()] }}
    );
    if (session) {
        consultaLivros.session(session);
    }
    const livros = await consultaLivros.lean();

    // Monta cada item do carirnho
    const itensCalculados = [];

    for(const [livroId, quantidade] of mapa) {

        const livro = livros.find(l => l._id.toString() === livroId);

        if(!livro) {
            itensCalculados.push({
                livroId,
                quantidade,
                disponivel: false,
                problema: 'LIVRO_NAO_ENCONTRADO'

            });
            continue;
        };

        const precoUnitario = precoParaCentavos(livro.preco);

        const item = {
            livroId,
            titulo: livro.titulo,
            precoUnitario,
            quantidade,
            totalDoItem: precoUnitario * quantidade,
            disponivel: true
        };

        if(livro.estoque < quantidade) {
            item.disponivel = false;
            item.problema = 'ESTOQUE_INSUFICIENTE';
        };

        itensCalculados.push(item);

    };

    // Soma só os itens disponiveis
    const subtotal = itensCalculados
        .filter(i => i.disponivel)
        .reduce((soma, i) => soma + i.totalDoItem, 0);
    
    return {
        itens: itensCalculados,
        subtotal,
        total: subtotal,
        valido: itensCalculados.every(i => i.disponivel
            
        )
    }

}