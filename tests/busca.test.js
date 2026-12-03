import assert from 'node:assert/strict';
import test from 'node:test';
import { criarRegexBusca } from '../src/utils/busca.js';

test('encontra termos sem acento em texto acentuado', () => {
    assert.match('Código limpo', criarRegexBusca('Codigo'));
});

test('mantém a busca parcial e ignora acentos informados', () => {
    assert.match('Código limpo', criarRegexBusca('digo'));
    assert.match('Codigo limpo', criarRegexBusca('díg'));
});

test('trata caracteres especiais como texto literal', () => {
    assert.doesNotMatch('Código limpo', criarRegexBusca('C.digo'));
});
