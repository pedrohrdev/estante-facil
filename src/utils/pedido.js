export const STATUS_PEDIDO = Object.freeze([
    'pendente',
    'pago',
    'enviado',
    'entregue',
    'cancelado'
]);

const TRANSICOES_STATUS_PEDIDO = Object.freeze({
    pendente: ['pago', 'cancelado'],
    pago: ['enviado', 'cancelado'],
    enviado: ['entregue'],
    entregue: [],
    cancelado: []
});

export function transicaoStatusPermitida(statusAtual, proximoStatus) {
    return TRANSICOES_STATUS_PEDIDO[statusAtual]?.includes(proximoStatus) ?? false;
}
