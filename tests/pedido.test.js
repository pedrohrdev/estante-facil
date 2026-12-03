import assert from 'node:assert/strict';
import test from 'node:test';
import { STATUS_PEDIDO, transicaoStatusPermitida } from '../src/utils/pedido.js';

test('permite somente as transições estritas de status', () => {
    assert.equal(transicaoStatusPermitida('pendente', 'pago'), true);
    assert.equal(transicaoStatusPermitida('pendente', 'cancelado'), true);
    assert.equal(transicaoStatusPermitida('pago', 'enviado'), true);
    assert.equal(transicaoStatusPermitida('pago', 'cancelado'), true);
    assert.equal(transicaoStatusPermitida('enviado', 'entregue'), true);
});

test('impede saltos de status e alterações após estados finais', () => {
    assert.equal(transicaoStatusPermitida('pendente', 'enviado'), false);
    assert.equal(transicaoStatusPermitida('enviado', 'cancelado'), false);
    assert.equal(transicaoStatusPermitida('entregue', 'cancelado'), false);
    assert.equal(transicaoStatusPermitida('cancelado', 'pago'), false);
    assert.equal(transicaoStatusPermitida('status-invalido', 'pago'), false);
});

test('mantém os status do fluxo sincronizados com o modelo', () => {
    assert.deepEqual(STATUS_PEDIDO, ['pendente', 'pago', 'enviado', 'entregue', 'cancelado']);
});
