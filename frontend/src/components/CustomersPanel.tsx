import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Pencil,
  RefreshCw,
  Search,
  UserRound,
  UserRoundCheck,
  UserRoundX,
} from 'lucide-react';
import {
  getCustomer,
  listCustomers,
  setCustomerActive,
  updateCustomer,
  type Customer,
} from '../lib/api';
import './CustomersPanel.css';

const CUSTOMER_PAGE_SIZE = 10;

interface CustomersPanelProps {
  token: string;
}

function isCustomer(value: unknown): value is Customer {
  return (
    typeof value === 'object' &&
    value !== null &&
    '_id' in value &&
    typeof value._id === 'string' &&
    'nome' in value &&
    typeof value.nome === 'string' &&
    'email' in value &&
    typeof value.email === 'string'
  );
}

function getCustomerList(response: Customer[] | { clientes?: Customer[] }) {
  if (Array.isArray(response)) return response.filter(isCustomer);
  return Array.isArray(response.clientes)
    ? response.clientes.filter(isCustomer)
    : [];
}

function getCustomerDetails(response: Customer | { cliente: Customer }) {
  if ('cliente' in response) return response.cliente;
  return response;
}

export function CustomersPanel({ token }: CustomersPanelProps) {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchDraft, setSearchDraft] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCustomers, setTotalCustomers] = useState(0);
  const [reloadCount, setReloadCount] = useState(0);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [savingId, setSavingId] = useState<string | null>(null);
  const [statusUpdatingId, setStatusUpdatingId] = useState<string | null>(null);
  const [detailsId, setDetailsId] = useState<string | null>(null);
  const [details, setDetails] = useState<Customer | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setSearch(searchDraft.trim());
      setPage(1);
    }, 250);
    return () => window.clearTimeout(timeout);
  }, [searchDraft]);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    async function loadCustomers() {
      setLoading(true);
      setError('');

      try {
        const response = await listCustomers(
          token,
          { page, limit: CUSTOMER_PAGE_SIZE, search },
          controller.signal,
        );
        if (!active) return;

        const customerList = getCustomerList(response);
        setCustomers(customerList);

        if (!Array.isArray(response) && response.paginacao) {
          setPage(response.paginacao.paginaAtual);
          setTotalPages(response.paginacao.totalPaginas);
          setTotalCustomers(response.paginacao.totalClientes);
        } else {
          setTotalPages(1);
          setTotalCustomers(customerList.length);
        }
      } catch (requestError) {
        if (!active) return;
        setError(
          requestError instanceof Error
            ? requestError.message
            : 'Não foi possível carregar os clientes.',
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadCustomers();
    return () => {
      active = false;
      controller.abort();
    };
  }, [page, reloadCount, search, token]);

  const visibleCustomers = useMemo(() => {
    if (!search) return customers;
    const normalizedSearch = search.toLocaleLowerCase('pt-BR');
    return customers.filter(
      (customer) =>
        customer.nome.toLocaleLowerCase('pt-BR').includes(normalizedSearch) ||
        customer.email.toLocaleLowerCase('pt-BR').includes(normalizedSearch),
    );
  }, [customers, search]);

  async function handleDetails(customer: Customer) {
    if (detailsId === customer._id) {
      setDetailsId(null);
      setDetails(null);
      return;
    }

    setDetailsId(customer._id);
    setDetails(null);
    setDetailsLoading(true);
    setError('');

    try {
      const response = await getCustomer(token, customer._id);
      const customerDetails = getCustomerDetails(response);
      setDetails(customerDetails);
      setCustomers((current) =>
        current.map((item) =>
          item._id === customerDetails._id ? customerDetails : item,
        ),
      );
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'Não foi possível consultar os dados deste cliente.',
      );
      setDetailsId(null);
    } finally {
      setDetailsLoading(false);
    }
  }

  function startEditing(customer: Customer) {
    setEditingId(customer._id);
    setEditName(customer.nome);
    setEditEmail(customer.email);
    setError('');
    setFeedback('');
  }

  async function handleUpdate(event: FormEvent<HTMLFormElement>, customer: Customer) {
    event.preventDefault();
    setSavingId(customer._id);
    setError('');
    setFeedback('');

    try {
      const response = await updateCustomer(token, customer._id, {
        nome: editName.trim(),
        email: editEmail.trim(),
      });
      setCustomers((current) =>
        current.map((item) =>
          item._id === customer._id ? response.cliente : item,
        ),
      );
      if (details?._id === customer._id) setDetails(response.cliente);
      setEditingId(null);
      setFeedback(response.message);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'Não foi possível atualizar o cliente.',
      );
    } finally {
      setSavingId(null);
    }
  }

  async function handleStatusToggle(customer: Customer) {
    setStatusUpdatingId(customer._id);
    setError('');
    setFeedback('');

    try {
      const nextActive = !customer.ativo;
      const response = await setCustomerActive(token, customer._id, nextActive);
      const updatedCustomer = response.cliente
        ? { ...customer, ...response.cliente }
        : { ...customer, ativo: nextActive };
      setCustomers((current) =>
        current.map((item) =>
          item._id === customer._id ? updatedCustomer : item,
        ),
      );
      if (details?._id === customer._id) setDetails(updatedCustomer);
      setFeedback(response.message);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'Não foi possível alterar o status do cliente.',
      );
    } finally {
      setStatusUpdatingId(null);
    }
  }

  return (
    <section className="customers-page" aria-labelledby="customers-title">
      <header className="customers-heading">
        <div>
          <p className="eyebrow">GESTÃO DA LIVRARIA</p>
          <h1 id="customers-title">Clientes<span>.</span></h1>
          <p>Consulte e mantenha os dados das contas de clientes.</p>
        </div>
        <span className="customers-heading-mark" aria-hidden="true">
          <UserRound size={23} />
        </span>
      </header>

      <section className="customers-list-section" aria-labelledby="customers-list-title">
        <header className="customers-list-heading">
          <div>
            <h2 id="customers-list-title">Contas de clientes</h2>
            <p>
              {totalCustomers} {totalCustomers === 1 ? 'cliente' : 'clientes'}
            </p>
          </div>
          <div className="customers-list-tools">
            <label className="customers-search">
              <span className="visually-hidden">Buscar cliente por nome ou e-mail</span>
              <Search size={16} aria-hidden="true" />
              <input
                type="search"
                value={searchDraft}
                onChange={(event) => setSearchDraft(event.target.value)}
                placeholder="Buscar nome ou e-mail"
              />
            </label>
            <button
              type="button"
              className="customers-refresh"
              onClick={() => setReloadCount((current) => current + 1)}
              disabled={loading}
              aria-label="Atualizar lista de clientes"
            >
              <RefreshCw size={16} aria-hidden="true" />
              <span>Atualizar</span>
            </button>
          </div>
        </header>

        {feedback && (
          <p className="form-feedback form-success customers-feedback" role="status">
            {feedback}
          </p>
        )}
        {error && (
          <div className="customers-error" role="alert">
            <p>{error}</p>
            <button type="button" onClick={() => setReloadCount((current) => current + 1)}>
              Tentar novamente
            </button>
          </div>
        )}

        {loading ? (
          <div className="customers-loading" aria-busy="true" aria-label="Carregando clientes">
            {Array.from({ length: 4 }, (_, index) => (
              <div className="customers-skeleton" key={index} />
            ))}
          </div>
        ) : visibleCustomers.length > 0 ? (
          <ul className="customers-list">
            {visibleCustomers.map((customer) => (
              <li className="customer-entry" key={customer._id}>
                {editingId === customer._id ? (
                  <form
                    className="customer-edit-form"
                    onSubmit={(event) => void handleUpdate(event, customer)}
                  >
                    <label className="form-field">
                      Nome
                      <input
                        type="text"
                        autoComplete="name"
                        required
                        value={editName}
                        onChange={(event) => setEditName(event.target.value)}
                        disabled={savingId === customer._id}
                      />
                    </label>
                    <label className="form-field">
                      E-mail
                      <input
                        type="email"
                        autoComplete="email"
                        required
                        value={editEmail}
                        onChange={(event) => setEditEmail(event.target.value)}
                        disabled={savingId === customer._id}
                      />
                    </label>
                    <div className="customer-edit-actions">
                      <button
                        className="primary-button"
                        type="submit"
                        disabled={savingId === customer._id}
                      >
                        {savingId === customer._id ? 'Salvando…' : 'Salvar alterações'}
                      </button>
                      <button
                        type="button"
                        className="customer-cancel-button"
                        onClick={() => setEditingId(null)}
                        disabled={savingId === customer._id}
                      >
                        Cancelar
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="customer-record">
                    <span className="customer-avatar" aria-hidden="true">
                      {customer.nome.charAt(0).toLocaleUpperCase('pt-BR')}
                    </span>
                    <div className="customer-identity">
                      <strong>{customer.nome}</strong>
                      <span>{customer.email}</span>
                    </div>
                    <span className={`customer-status ${customer.ativo ? 'is-active' : 'is-inactive'}`}>
                      <span aria-hidden="true" />
                      {customer.ativo ? 'Ativo' : 'Inativo'}
                    </span>
                    <div className="customer-actions">
                      <button
                        type="button"
                        className="customer-action"
                        onClick={() => void handleDetails(customer)}
                        aria-label={`${detailsId === customer._id ? 'Ocultar' : 'Ver'} detalhes de ${customer.nome}`}
                        title={detailsId === customer._id ? 'Ocultar detalhes' : 'Ver detalhes'}
                      >
                        {detailsId === customer._id ? (
                          <EyeOff size={15} aria-hidden="true" />
                        ) : (
                          <Eye size={15} aria-hidden="true" />
                        )}
                        <span>Detalhes</span>
                      </button>
                      <button
                        type="button"
                        className="customer-action"
                        onClick={() => startEditing(customer)}
                        aria-label={`Editar ${customer.nome}`}
                      >
                        <Pencil size={14} aria-hidden="true" />
                        <span>Editar</span>
                      </button>
                      <button
                        type="button"
                        className={`customer-action ${customer.ativo ? 'customer-deactivate' : 'customer-activate'}`}
                        onClick={() => void handleStatusToggle(customer)}
                        disabled={statusUpdatingId === customer._id}
                        aria-label={`${customer.ativo ? 'Desativar' : 'Ativar'} conta de ${customer.nome}`}
                      >
                        {customer.ativo ? (
                          <UserRoundX size={15} aria-hidden="true" />
                        ) : (
                          <UserRoundCheck size={15} aria-hidden="true" />
                        )}
                        <span>
                          {statusUpdatingId === customer._id
                            ? 'Salvando…'
                            : customer.ativo
                              ? 'Desativar'
                              : 'Ativar'}
                        </span>
                      </button>
                    </div>
                  </div>
                )}

                {detailsId === customer._id && (
                  <div className="customer-details">
                    {detailsLoading ? (
                      <p role="status">Carregando dados do cliente…</p>
                    ) : details ? (
                      <dl>
                        <div>
                          <dt>Nome</dt>
                          <dd>{details.nome}</dd>
                        </div>
                        <div>
                          <dt>E-mail</dt>
                          <dd>{details.email}</dd>
                        </div>
                        {details.createdAt && (
                          <div>
                            <dt>Conta criada</dt>
                            <dd>
                              {new Intl.DateTimeFormat('pt-BR', {
                                dateStyle: 'medium',
                              }).format(new Date(details.createdAt))}
                            </dd>
                          </div>
                        )}
                        <div>
                          <dt>Status</dt>
                          <dd>{details.ativo ? 'Ativo' : 'Inativo'}</dd>
                        </div>
                      </dl>
                    ) : null}
                  </div>
                )}
              </li>
            ))}
          </ul>
        ) : !error ? (
          <div className="customers-empty" role="status">
            <UserRound size={24} aria-hidden="true" />
            <h3>{search ? 'Nenhum cliente encontrado' : 'Nenhum cliente cadastrado'}</h3>
            <p>
              {search
                ? 'Tente buscar por outro nome ou e-mail.'
                : 'Os clientes aparecerão aqui após criarem uma conta.'}
            </p>
          </div>
        ) : null}

        {!loading && totalPages > 1 && (
          <nav className="customers-pagination" aria-label="Paginação dos clientes">
            <button
              type="button"
              onClick={() => setPage((current) => current - 1)}
              disabled={page <= 1}
            >
              <ChevronLeft size={16} aria-hidden="true" />
              Anterior
            </button>
            <span>Página {page} de {totalPages}</span>
            <button
              type="button"
              onClick={() => setPage((current) => current + 1)}
              disabled={page >= totalPages}
            >
              Próxima
              <ChevronRight size={16} aria-hidden="true" />
            </button>
          </nav>
        )}
      </section>
      <p className="customers-api-note">
        O resultado atual do servidor pode conter no máximo 10 clientes.
      </p>
    </section>
  );
}
