import User from '../models/user.model.js';
import RecursoJaCadastrado from '../errors/RecursoJaCadastrado.js';

export async function criarFuncionarioService({ nome, email, senha, perfil }) {
    
    // Precisamos retornar o perfil de funcionario como funcionario, mesmo que o usuario tente criar um funcionario com perfil de admin ou dono.
    perfil = 'funcionario';

    // Email ja existe?
    const emailJaCadastrado = await User.findOne({ email: email});

    if(emailJaCadastrado) {
        throw new RecursoJaCadastrado('O e-mail informado ja está em uso.');
    }

    const funcionarioCriado = await User.create(
        {
            nome, email, senha, perfil: perfil
        }
    );

    return {
        id: funcionarioCriado.id,
        nome: funcionarioCriado.nome,
        email: funcionarioCriado.email,
        perfil: funcionarioCriado.perfil   
    }

};

export async function listarFuncionariosService({ skip, limit, ordenacao }) {

    const [funcionarios, totalFuncionarios] = await Promise.all([
        User.find({ perfil: 'funcionario' })
            .sort(ordenacao)
            .skip(skip)
            .limit(limit),
        User.countDocuments({ perfil: 'funcionario' })
    ]);

    const totalPaginas = Math.ceil(totalFuncionarios / limit);

    return {
        message: 'Funcionários listados com sucesso!',
        funcionarios,
        paginação: {
            paginaAtual: Math.floor(skip / limit) + 1,
            itensPorPagina: limit,
            totalFuncionarios,
            totalPaginas
        }
    }

};

export async function atualizarFuncionarioService(id, { nome, email, senha }) {

    const funcionario = await User.findById(id).select('+tokenVersion');

    if (!funcionario) {
        throw new Error('Funcionário não encontrado.');
    }

    let credenciaisAlteradas = false;

    if (nome) funcionario.nome = nome;
    if (email) {
        const emailNormalizado = email.trim().toLowerCase();
        if (emailNormalizado !== funcionario.email) {
            funcionario.email = emailNormalizado;
            credenciaisAlteradas = true;
        }
    }
    if (senha) {
        funcionario.senha = senha;
        credenciaisAlteradas = true;
    }
    if (credenciaisAlteradas) {
        funcionario.tokenVersion = (funcionario.tokenVersion ?? 0) + 1;
    }

    await funcionario.save();

    return {
        id: funcionario.id,
        nome: funcionario.nome,
        email: funcionario.email,
        perfil: funcionario.perfil
    };

};

export async function deletarFuncionarioService(id) {

    const funcionario = await User.findByIdAndDelete(id);

    if (!funcionario) {
        throw new Error('Funcionário não encontrado.');
    }

    return {
        message: 'Funcionário deletado com sucesso!',
        funcionario: {
            id: funcionario.id,
            nome: funcionario.nome,
            email: funcionario.email,
            perfil: funcionario.perfil
        }
    }

};