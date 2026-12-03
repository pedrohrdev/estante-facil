import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  RefreshCw,
} from 'lucide-react';
import {
  ApiError,
  listOrders,
  updateOrderStatus,
  type Order,
  type OrderStatus,
  type UserProfile,
} from '../lib/api';
import { formatCents } from '../lib/format';
import './OrdersPanel.css';

const PAGE_SIZE = 10;
const ORDER_STATUSES: OrderStatus[] = [
  'pendente',
  'pago',
  'enviado',
  'entregue',
  'cancelado',
];
const NEXT_STATUSES: Record<OrderStatus, OrderStatus[]> = {
  pendente: ['pago', 'cancelado'],
  pago: ['enviado', 'cancelado'],
  enviado: ['entregue'],
  entregue: [],
  cancelado: [],
};
const STATUS_LABELS: Record<OrderStatus, string> = {
  pendente: 'Pendente',
  pago: 'Pago',
  enviado: 'Enviado',
  entregue: 'Entregue',
  cancelado: 'Cancelado',
};
const ORDER_DATE_FORMAT = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'medium',
  timeStyle: 'short',
});

interface OrdersPanelProps {
  token: string;
  profile: UserProfile | null;
  refreshKey: number;
  onBackToCatalog: () => void;
}

export function OrdersPanel({
  token,
  profile,
  refreshKey,
  onBackToCatalog,
}: OrdersPanelProps) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [statusFilter, setStatusFilter] = useState<OrderStatus | ''>('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [totalOrders, setTotalOrders] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [statusDrafts, setStatusDrafts] = useState<
    Record<string, OrderStatus | ''>
  >({});
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);
  const [reloadCount, setReloadCount] = useState(0);
  const displayError =
    profile === null
      ? 'Não foi possível identificar o perfil da conta. Saia e entre novamente.'
      : error;

  useEffect(() => {
    if (!profile) return;

    const activeProfile = profile;
    const controller = new AbortController();
    let active = true;

    async function loadOrders() {
      setLoading(true);
      setError('');

      try {
        const response = await listOrders(
          token,
          activeProfile,
          { status: statusFilter, page, limit: PAGE_SIZE },
          controller.signal,
        );
        if (!active) return;

        setOrders(response.pedidos);
        setTotalPages(response.paginacao.totalPaginas);
        setTotalOrders(response.paginacao.totalPedidos);
        setStatusDrafts({});
      } catch (requestError) {
        if (!active) return;
        setError(
          requestError instanceof ApiError && requestError.status === 401
            ? 'Sua sessão expirou. Saia da conta e entre novamente.'
            : requestError instanceof Error
              ? requestError.message
              : 'Não foi possível carregar os pedidos.',
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadOrders();
    return () => {
      active = false;
      controller.abort();
    };
  }, [page, profile, reloadCount, refreshKey, statusFilter, token]);

  async function handleStatusUpdate(order: Order) {
    const nextStatus = statusDrafts[order._id];
    if (!nextStatus) return;

    setUpdatingOrderId(order._id);
    setFeedback('');
    setError('');

    try {
      await updateOrderStatus(token, order._id, nextStatus);
      setStatusDrafts((current) => ({ ...current, [order._id]: '' }));
      setFeedback(
        `Pedido atualizado para ${STATUS_LABELS[nextStatus].toLowerCase()}.`,
      );
      setReloadCount((current) => current + 1);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'Não foi possível atualizar o pedido.',
      );
    } finally {
      setUpdatingOrderId(null);
    }
  }

  function changeStatusFilter(status: OrderStatus | '') {
    setStatusFilter(status);
    setPage(1);
    setFeedback('');
  }

  return (
    <section className="orders-page" aria-labelledby="orders-title">
      <button
        type="button"
        className="orders-back-link"
        onClick={onBackToCatalog}
      >
        <ArrowLeft size={16} aria-hidden="true" />
        Voltar ao catálogo
      </button>

      <header className="orders-heading">
        <div>
          <p className="eyebrow">
            {profile === 'cliente' ? 'SUA ESTANTE' : 'GESTÃO DA LIVRARIA'}
          </p>
          <h1 id="orders-title">
            {profile === 'cliente' ? 'Meus pedidos' : 'Pedidos'}
            <span>.</span>
          </h1>
          <p>
            {profile === 'cliente'
              ? 'Acompanhe o caminho das suas próximas leituras.'
              : 'Consulte os pedidos e atualize cada etapa.'}
          </p>
        </div>
        <div className="orders-count" aria-live="polite">
          <strong>{totalOrders}</strong>
          <span>{totalOrders === 1 ? 'pedido' : 'pedidos'}</span>
        </div>
      </header>

      <div className="orders-toolbar">
        <label htmlFor="order-status-filter">Filtrar por status</label>
        <select
          id="order-status-filter"
          value={statusFilter}
          onChange={(event) =>
            changeStatusFilter(event.target.value as OrderStatus | '')
          }
        >
          <option value="">Todos os status</option>
          {ORDER_STATUSES.map((status) => (
            <option key={status} value={status}>
              {STATUS_LABELS[status]}
            </option>
          ))}
        </select>
        <button
          type="button"
          className="orders-refresh-button"
          onClick={() => setReloadCount((current) => current + 1)}
          disabled={loading}
        >
          <RefreshCw size={15} aria-hidden="true" />
          Atualizar lista
        </button>
      </div>

      {displayError && (
        <div className="orders-error" role="alert">
          <AlertCircle size={18} aria-hidden="true" />
          <p>{displayError}</p>
          {profile && (
            <button
              type="button"
              onClick={() => setReloadCount((current) => current + 1)}
            >
              Tentar novamente
            </button>
          )}
        </div>
      )}

      {feedback && (
        <p className="orders-feedback" role="status">
          {feedback}
        </p>
      )}

      {loading ? (
        <div
          className="orders-list"
          aria-busy="true"
          aria-label="Carregando pedidos"
        >
          {Array.from({ length: 3 }, (_, index) => (
            <div className="order-skeleton" key={index} />
          ))}
        </div>
      ) : orders.length > 0 ? (
        <div className="orders-list">
          {orders.map((order) => {
            const nextStatuses = NEXT_STATUSES[order.status];
            const selectedStatus = statusDrafts[order._id] ?? '';
            const customer =
              typeof order.cliente === 'object' && order.cliente !== null
                ? order.cliente
                : null;

            return (
              <article className="order-entry" key={order._id}>
                <header className="order-entry-header">
                  <div>
                    <p className="order-reference">
                      Pedido{' '}
                      <strong>#{order._id.slice(-6).toUpperCase()}</strong>
                    </p>
                    <p className="order-date">
                      {Number.isNaN(Date.parse(order.createdAt))
                        ? 'Data indisponível'
                        : ORDER_DATE_FORMAT.format(new Date(order.createdAt))}
                    </p>
                    {profile !== 'cliente' && (
                      <p className="order-customer">
                        <span>Cliente</span>
                        {customer ? (
                          <>
                            <strong>{customer.nome}</strong>
                            <span>{customer.email}</span>
                          </>
                        ) : (
                          <strong>Cadastro do cliente indisponível</strong>
                        )}
                      </p>
                    )}
                  </div>
                  <span className={`order-status order-status-${order.status}`}>
                    {STATUS_LABELS[order.status]}
                  </span>
                </header>

                <ul className="order-items">
                  {order.itens.map((item, index) => (
                    <li key={`${order._id}-${item.livro}-${index}`}>
                      <span>
                        <strong>{item.titulo}</strong>
                        <small>
                          {item.quantidade}{' '}
                          {item.quantidade === 1 ? 'unidade' : 'unidades'}
                        </small>
                      </span>
                      <span>
                        {formatCents(item.precoUnitario * item.quantidade)}
                      </span>
                    </li>
                  ))}
                </ul>

                <footer className="order-entry-footer">
                  <span>Total do pedido</span>
                  <strong>{formatCents(order.total)}</strong>
                </footer>

                {profile && profile !== 'cliente' && (
                  <div className="order-status-editor">
                    {nextStatuses.length > 0 ? (
                      <>
                        <label htmlFor={`status-${order._id}`}>
                          Atualizar status
                        </label>
                        <select
                          id={`status-${order._id}`}
                          value={selectedStatus}
                          onChange={(event) =>
                            setStatusDrafts((current) => ({
                              ...current,
                              [order._id]: event.target.value as
                                OrderStatus | '',
                            }))
                          }
                        >
                          <option value="">Selecione uma etapa</option>
                          {nextStatuses.map((status) => (
                            <option key={status} value={status}>
                              {STATUS_LABELS[status]}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          className="primary-button"
                          disabled={
                            !selectedStatus || updatingOrderId === order._id
                          }
                          onClick={() => void handleStatusUpdate(order)}
                        >
                          {updatingOrderId === order._id
                            ? 'Salvando…'
                            : 'Salvar status'}
                        </button>
                      </>
                    ) : (
                      <p>Este pedido está em uma etapa final.</p>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      ) : !displayError ? (
        <div className="orders-empty" role="status">
          <ClipboardList size={25} strokeWidth={1.5} aria-hidden="true" />
          <h2>
            {statusFilter
              ? 'Nenhum pedido com esse status.'
              : 'Nenhum pedido por aqui ainda.'}
          </h2>
          <p>
            {profile === 'cliente'
              ? 'Seus pedidos aparecerão aqui depois que você confirmar uma compra.'
              : 'Os pedidos que precisam de acompanhamento aparecerão nesta lista.'}
          </p>
          {profile === 'cliente' && (
            <button
              type="button"
              className="text-button"
              onClick={onBackToCatalog}
            >
              Explorar livros
            </button>
          )}
        </div>
      ) : null}

      {totalPages > 1 && (
        <nav className="orders-pagination" aria-label="Paginação dos pedidos">
          <button
            type="button"
            onClick={() => setPage((current) => current - 1)}
            disabled={page <= 1 || loading}
          >
            <ChevronLeft size={16} aria-hidden="true" />
            Anterior
          </button>
          <span>
            Página {page} de {totalPages}
          </span>
          <button
            type="button"
            onClick={() => setPage((current) => current + 1)}
            disabled={page >= totalPages || loading}
          >
            Próxima
            <ChevronRight size={16} aria-hidden="true" />
          </button>
        </nav>
      )}
    </section>
  );
}
