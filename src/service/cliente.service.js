import User from '../models/user.model.js';
import NaoEncontrado from '../errors/NaoEncontrado.js';
import RequisicaoIncorreta from '../errors/RequisicaoIncorreta.js';

const CUSTOMER_PAGE_SIZE_MAX = 50;

function publicCustomer(cliente) {
    return {
        _id: cliente._id,
        nome: cliente.nome,
        email: cliente.email,
        perfil: cliente.perfil,
        ativo: cliente.ativo,
        createdAt: cliente.createdAt,
        updatedAt: cliente.updatedAt
    };
}

function positiveInteger(value, fallback) {
    const parsed = Number.parseInt(value, 10);
    return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

function escapeRegex(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function listarClientesService({ page: pageValue, limit: limitValue, busca = '' } = {}) {
    const page = positiveInteger(pageValue, 1);
    const limit = Math.min(positiveInteger(limitValue, 10), CUSTOMER_PAGE_SIZE_MAX);
    const filtro = { perfil: 'cliente' };
    const termo = typeof busca === 'string' ? busca.trim() : '';

    if (termo) {
        const termoLiteral = new RegExp(escapeRegex(termo), 'i');
        filtro.$or = [
            { nome: termoLiteral },
            { email: termoLiteral }
        ];
    }

    const [clientes, totalClientes] = await Promise.all([
        User.find(filtro)
            .select('-senha -tokenVersion -__v')
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(limit),
        User.countDocuments(filtro)
    ]);

    return {
        message: clientes.length
            ? 'Clientes listados com sucesso.'
            : 'Nenhum cliente encontrado.',
        clientes: clientes.map(publicCustomer),
        paginacao: {
            paginaAtual: page,
            itensPorPagina: limit,
            totalClientes,
            totalPaginas: Math.ceil(totalClientes / limit)
        }
    };
}

export async function buscarClientePorIdService(id) {
    const cliente = await User.findOne({ _id: id, perfil: 'cliente' })
        .select('-senha -tokenVersion -__v');

    if (!cliente) {
        throw new NaoEncontrado('Cliente não encontrado.');
    }

    return publicCustomer(cliente);
}

export async function atualizarClienteService(id, dadosAtualizados = {}) {
    const camposPermitidos = ['nome', 'email'];
    const camposRecebidos = Object.keys(dadosAtualizados);

    if (
        camposRecebidos.length === 0 ||
        camposRecebidos.some((campo) => !camposPermitidos.includes(campo))
    ) {
        throw new RequisicaoIncorreta('Informe somente nome e e-mail para atualizar o cliente.');
    }

    const cliente = await User.findOne({ _id: id, perfil: 'cliente' })
        .select('+tokenVersion');

    if (!cliente) {
        throw new NaoEncontrado('Cliente não encontrado.');
    }

    if (dadosAtualizados.nome !== undefined) {
        cliente.nome = dadosAtualizados.nome;
    }

    if (dadosAtualizados.email !== undefined) {
        const emailNormalizado = dadosAtualizados.email.trim().toLowerCase();
        if (emailNormalizado !== cliente.email) {
            cliente.email = emailNormalizado;
            cliente.tokenVersion = (cliente.tokenVersion ?? 0) + 1;
        }
    }

    await cliente.save();
    return publicCustomer(cliente);
}

export async function atualizarStatusClienteService(id, ativo) {
    if (typeof ativo !== 'boolean') {
        throw new RequisicaoIncorreta('O campo ativo deve ser verdadeiro ou falso.');
    }

    const cliente = await User.findOneAndUpdate(
        { _id: id, perfil: 'cliente' },
        { $set: { ativo } },
        { new: true, runValidators: true }
    ).select('-senha -tokenVersion -__v');

    if (!cliente) {
        throw new NaoEncontrado('Cliente não encontrado.');
    }

    return publicCustomer(cliente);
}
