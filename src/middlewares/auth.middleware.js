import jwt from 'jsonwebtoken';
import User from '../models/user.model.js';
import AcessoProibido from '../errors/AcessoProibido.js';
import NaoAutorizado from '../errors/NaoAutorizado.js';

export async function autenticar(req, res, next) {

    const { authorization } = req.headers;

    if(!authorization || !authorization.startsWith('Bearer ')) {
        return next(new NaoAutorizado('Token não informado.'))
    };

    const token = authorization.split(' ')[1];

    let payload;
    try {
        payload = jwt.verify(token, process.env.JWT_SECRET);
    } catch {
        return next(new NaoAutorizado('Token inválido ou expirado'));
    }

    if (
        typeof payload !== 'object' ||
        payload === null ||
        typeof payload.id !== 'string' ||
        !Number.isInteger(payload.tokenVersion)
    ) {
        return next(new NaoAutorizado('Sessão inválida. Entre novamente.'));
    }

    try {
        const usuario = await User.findById(payload.id).select('+tokenVersion');

        if (!usuario) {
            return next(new NaoAutorizado('Sua sessão foi encerrada. Entre novamente.'));
        }

        if (usuario.ativo === false) {
            return next(new NaoAutorizado('Esta conta está desativada.'));
        }

        if ((usuario.tokenVersion ?? 0) !== payload.tokenVersion) {
            return next(new NaoAutorizado('Sua sessão foi encerrada. Entre novamente.'));
        }

        req.user = { id: usuario.id, perfil: usuario.perfil };
        return next();
    } catch (erro) {
        return next(erro);
    }

}

export function autorizar(...perfisPermitidos) {
    return function (req, res, next) {
        if (!req.user) {
            return next(new NaoAutorizado('Autenticação necessária.'));
        }

        if (!perfisPermitidos.includes(req.user.perfil)) {
            return next(new AcessoProibido());
        }

        return next();
    };
}