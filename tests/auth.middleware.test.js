import assert from 'node:assert/strict';
import test from 'node:test';
import jwt from 'jsonwebtoken';
import User from '../src/models/user.model.js';
import { autenticar } from '../src/middlewares/auth.middleware.js';
import { atualizarFuncionarioService } from '../src/service/funcionario.service.js';

const JWT_SECRET_FOR_TESTS = 'test-secret-for-session-invalidation';

function createRequest(token) {
    return {
        headers: {
            authorization: `Bearer ${token}`
        }
    };
}

function mockUserLookup(t, user) {
    t.mock.method(User, 'findById', () => ({
        select: async () => user
    }));
}

test('rejects a token when the user credential version has changed', async (t) => {
    const previousSecret = process.env.JWT_SECRET;
    process.env.JWT_SECRET = JWT_SECRET_FOR_TESTS;
    t.after(() => {
        if (previousSecret === undefined) {
            delete process.env.JWT_SECRET;
        } else {
            process.env.JWT_SECRET = previousSecret;
        }
    });

    mockUserLookup(t, { id: 'employee-id', perfil: 'funcionario', ativo: true, tokenVersion: 1 });
    const token = jwt.sign(
        { id: 'employee-id', perfil: 'funcionario', tokenVersion: 0 },
        JWT_SECRET_FOR_TESTS
    );
    let nextError;

    await autenticar(createRequest(token), {}, (error) => {
        nextError = error;
    });

    assert.equal(nextError?.status, 401);
});

test('authenticates a token when its credential version matches the user', async (t) => {
    const previousSecret = process.env.JWT_SECRET;
    process.env.JWT_SECRET = JWT_SECRET_FOR_TESTS;
    t.after(() => {
        if (previousSecret === undefined) {
            delete process.env.JWT_SECRET;
        } else {
            process.env.JWT_SECRET = previousSecret;
        }
    });

    mockUserLookup(t, { id: 'employee-id', perfil: 'funcionario', ativo: true, tokenVersion: 2 });
    const token = jwt.sign(
        { id: 'employee-id', perfil: 'cliente', tokenVersion: 2 },
        JWT_SECRET_FOR_TESTS
    );
    let nextError;
    const request = createRequest(token);

    await autenticar(request, {}, (error) => {
        nextError = error;
    });

    assert.equal(nextError, undefined);
    assert.deepEqual(request.user, { id: 'employee-id', perfil: 'funcionario' });
});

test('rejects a token when the account is inactive', async (t) => {
    const previousSecret = process.env.JWT_SECRET;
    process.env.JWT_SECRET = JWT_SECRET_FOR_TESTS;
    t.after(() => {
        if (previousSecret === undefined) {
            delete process.env.JWT_SECRET;
        } else {
            process.env.JWT_SECRET = previousSecret;
        }
    });

    mockUserLookup(t, { id: 'employee-id', perfil: 'funcionario', ativo: false, tokenVersion: 0 });
    const token = jwt.sign(
        { id: 'employee-id', perfil: 'funcionario', tokenVersion: 0 },
        JWT_SECRET_FOR_TESTS
    );
    let nextError;

    await autenticar(createRequest(token), {}, (error) => {
        nextError = error;
    });

    assert.equal(nextError?.status, 401);
    assert.equal(nextError?.message, 'Esta conta está desativada.');
});

test('increments the token version when the employee email changes', async (t) => {
    const employee = {
        id: 'employee-id',
        nome: 'Funcionário',
        email: 'old@example.com',
        perfil: 'funcionario',
        tokenVersion: 0,
        save: async () => {}
    };
    mockUserLookup(t, employee);

    await atualizarFuncionarioService('employee-id', { email: ' NEW@example.com ' });

    assert.equal(employee.email, 'new@example.com');
    assert.equal(employee.tokenVersion, 1);
});

test('increments the token version when the employee password changes', async (t) => {
    const employee = {
        id: 'employee-id',
        nome: 'Funcionário',
        email: 'employee@example.com',
        perfil: 'funcionario',
        tokenVersion: 4,
        save: async () => {}
    };
    mockUserLookup(t, employee);

    await atualizarFuncionarioService('employee-id', { senha: 'new-password' });

    assert.equal(employee.tokenVersion, 5);
});

test('does not increment the token version for a name-only update', async (t) => {
    const employee = {
        id: 'employee-id',
        nome: 'Nome antigo',
        email: 'employee@example.com',
        perfil: 'funcionario',
        tokenVersion: 3,
        save: async () => {}
    };
    mockUserLookup(t, employee);

    await atualizarFuncionarioService('employee-id', { nome: 'Nome novo' });

    assert.equal(employee.nome, 'Nome novo');
    assert.equal(employee.tokenVersion, 3);
});
