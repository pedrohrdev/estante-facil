import { useEffect, useState, type FormEvent } from 'react';
import { ChevronLeft, ChevronRight, Pencil, RefreshCw, Trash2, UserPlus } from 'lucide-react';
import { ApiError, createEmployee, deleteEmployee, listEmployees, type Employee } from '../lib/api';
import { EmployeeEditForm } from './EmployeeEditForm';
import './EmployeesPanel.css';

const EMPLOYEE_PAGE_SIZE = 10;

interface EmployeesPanelProps {
  token: string;
}

export function EmployeesPanel({ token }: EmployeesPanelProps) {
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [createdEmployee, setCreatedEmployee] = useState<Employee | null>(null);
  const [successMessage, setSuccessMessage] = useState('');
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loadingEmployees, setLoadingEmployees] = useState(true);
  const [listError, setListError] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [totalEmployees, setTotalEmployees] = useState(0);
  const [sortBy, setSortBy] = useState<'nome' | 'email'>('nome');
  const [order, setOrder] = useState<'asc' | 'desc'>('asc');
  const [reloadCount, setReloadCount] = useState(0);
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
  const [updateMessage, setUpdateMessage] = useState('');
  const [confirmingDeleteId, setConfirmingDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState('');
  const [deleteMessage, setDeleteMessage] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    async function loadEmployees() {
      setLoadingEmployees(true);
      setListError('');

      try {
        const response = await listEmployees(
          token,
          { page, limit: EMPLOYEE_PAGE_SIZE, sortBy, order },
          controller.signal,
        );
        if (!active) return;

        setEmployees(response.funcionarios);
        setTotalPages(response['pagina\u00e7\u00e3o'].totalPaginas);
        setTotalEmployees(response['pagina\u00e7\u00e3o'].totalFuncionarios);
      } catch (requestError) {
        if (!active) return;
        setListError(
          requestError instanceof ApiError
            ? `${requestError.message} (HTTP ${requestError.status})`
            : requestError instanceof Error
              ? requestError.message
              : 'Não foi possível carregar os funcionários.',
        );
      } finally {
        if (active) setLoadingEmployees(false);
      }
    }

    void loadEmployees();
    return () => {
      active = false;
      controller.abort();
    };
  }, [order, page, reloadCount, sortBy, token]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError('');
    setSuccessMessage('');
    setCreatedEmployee(null);

    try {
      const response = await createEmployee(token, { nome, email, senha });
      setCreatedEmployee(response.funcionario);
      setSuccessMessage(response.message);
      setNome('');
      setEmail('');
      setSenha('');
      setPage(1);
      setReloadCount((current) => current + 1);
    } catch (requestError) {
      setError(
        requestError instanceof ApiError
          ? `${requestError.message} (HTTP ${requestError.status})`
          : requestError instanceof Error
            ? requestError.message
            : 'Não foi possível cadastrar o funcionário.',
      );
    } finally {
      setLoading(false);
    }
  }

  function handleEmployeeUpdated(message: string) {
    setEditingEmployee(null);
    setUpdateMessage(message);
    setPage(1);
    setReloadCount((current) => current + 1);
  }

  async function handleDeleteEmployee(employee: Employee) {
    const employeeId = employee._id ?? employee.id;
    if (!employeeId) {
      setDeleteError('Não foi possível identificar este funcionário para excluir.');
      return;
    }

    setDeletingId(employeeId);
    setDeleteError('');
    setDeleteMessage('');

    try {
      const response = await deleteEmployee(token, employeeId);
      setDeleteMessage(response.message);
      setConfirmingDeleteId(null);
      setEditingEmployee(null);
      setTotalEmployees((current) => Math.max(0, current - 1));

      if (employees.length === 1 && page > 1) {
        setPage((current) => current - 1);
      } else {
        setReloadCount((current) => current + 1);
      }
    } catch (requestError) {
      setDeleteError(
        requestError instanceof ApiError
          ? `${requestError.message} (HTTP ${requestError.status})`
          : requestError instanceof Error
            ? requestError.message
            : 'Não foi possível excluir o funcionário.',
      );
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <section className="employees-page" aria-labelledby="employees-title">
      <header className="employees-heading">
        <div>
          <p className="eyebrow">GESTÃO DA LIVRARIA</p>
          <h1 id="employees-title">Funcionários<span>.</span></h1>
          <p>Cadastre uma conta para alguém da equipe.</p>
        </div>
        <span className="employees-heading-mark" aria-hidden="true">
          <UserPlus size={25} strokeWidth={1.5} />
        </span>
      </header>

      <div className="employees-layout">
        <form className="employees-form" onSubmit={handleSubmit}>
          <div className="employees-form-heading">
            <h2>Novo funcionário</h2>
            <p>Preencha os dados de acesso. O perfil é definido pelo sistema.</p>
          </div>

          <label className="form-field" htmlFor="employee-name">
            Nome
            <input
              id="employee-name"
              name="nome"
              type="text"
              autoComplete="name"
              value={nome}
              onChange={(event) => setNome(event.target.value)}
              required
            />
          </label>

          <label className="form-field" htmlFor="employee-email">
            E-mail
            <input
              id="employee-email"
              name="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </label>

          <label className="form-field" htmlFor="employee-password">
            Senha inicial
            <input
              id="employee-password"
              name="senha"
              type="password"
              autoComplete="new-password"
              value={senha}
              onChange={(event) => setSenha(event.target.value)}
              required
            />
          </label>

          {error && (
            <p className="form-feedback employees-error" role="alert">
              {error}
            </p>
          )}

          {successMessage && createdEmployee && (
            <div className="form-feedback form-success employees-success" role="status">
              <p>{successMessage}</p>
              <dl>
                <div>
                  <dt>Nome</dt>
                  <dd>{createdEmployee.nome}</dd>
                </div>
                <div>
                  <dt>E-mail</dt>
                  <dd>{createdEmployee.email}</dd>
                </div>
                <div>
                  <dt>Perfil retornado</dt>
                  <dd>{createdEmployee.perfil}</dd>
                </div>
              </dl>
            </div>
          )}

          <button className="primary-button employees-submit" type="submit" disabled={loading}>
            {loading ? 'Cadastrando…' : 'Cadastrar funcionário'}
          </button>
        </form>

        <aside className="employees-note">
          <h2>Depois do cadastro</h2>
          <p>
            A pessoa poderá entrar com o e-mail e a senha inicial. A senha não
            será exibida nesta tela depois do envio.
          </p>
          <p>
            Use um e-mail que ainda não esteja cadastrado para testar um novo
            funcionário.
          </p>
        </aside>
      </div>

      <section className="employees-list-section" aria-labelledby="employees-list-title">
        <header className="employees-list-heading">
          <div>
            <h2 id="employees-list-title">Equipe cadastrada</h2>
            <p>
              {totalEmployees} {totalEmployees === 1 ? 'funcionário' : 'funcionários'}
            </p>
          </div>
          <div className="employees-list-tools">
            <label>
              <span className="visually-hidden">Ordenar funcionários por</span>
              <select
                value={sortBy}
                onChange={(event) => {
                  setPage(1);
                  setSortBy(event.target.value as 'nome' | 'email');
                }}
              >
                <option value="nome">Nome</option>
                <option value="email">E-mail</option>
              </select>
            </label>
            <button
              type="button"
              className="employees-refresh"
              onClick={() => setReloadCount((current) => current + 1)}
              disabled={loadingEmployees}
              aria-label="Atualizar lista de funcionários"
            >
              <RefreshCw size={16} aria-hidden="true" />
              <span>Atualizar</span>
            </button>
            <button
              type="button"
              className="employees-order"
              onClick={() => setOrder((current) => current === 'asc' ? 'desc' : 'asc')}
              aria-label={order === 'asc' ? 'Ordenação crescente; mudar para decrescente' : 'Ordenação decrescente; mudar para crescente'}
              title={order === 'asc' ? 'Ordem crescente' : 'Ordem decrescente'}
            >
              {order === 'asc' ? 'A–Z' : 'Z–A'}
            </button>
          </div>
        </header>

        {updateMessage && (
          <p className="form-feedback form-success employees-update-success" role="status">
            {updateMessage}
          </p>
        )}
        {deleteMessage && (
          <p className="form-feedback form-success employees-update-success" role="status">
            {deleteMessage}
          </p>
        )}

        {listError && (
          <div className="employees-list-error" role="alert">
            <p>{listError}</p>
            <button type="button" onClick={() => setReloadCount((current) => current + 1)}>
              Tentar novamente
            </button>
          </div>
        )}

        {loadingEmployees ? (
          <div className="employees-list-loading" aria-busy="true" aria-label="Carregando funcionários">
            {Array.from({ length: 3 }, (_, index) => (
              <div className="employee-skeleton" key={index} />
            ))}
          </div>
        ) : listError ? null : employees.length > 0 ? (
          <ul className="employees-list">
            {employees.map((employee) => (
              <li className="employee-entry" key={employee._id ?? employee.id ?? employee.email}>
                <div className="employee-record">
                  <div className="employee-identity">
                    <strong>{employee.nome}</strong>
                    <span>{employee.email}</span>
                  </div>
                  <span className="employee-profile">Funcionário</span>
                  <div className="employee-actions">
                    <button
                      type="button"
                      className="employee-edit-trigger"
                      onClick={() => {
                        setEditingEmployee(employee);
                        setUpdateMessage('');
                      }}
                      disabled={!employee._id && !employee.id}
                      aria-label={`Editar ${employee.nome}`}
                    >
                      <Pencil size={15} aria-hidden="true" />
                      <span>Editar</span>
                    </button>
                    <button
                      type="button"
                      className="employee-delete-trigger"
                      onClick={() => {
                        setConfirmingDeleteId(employee._id ?? employee.id ?? null);
                        setDeleteError('');
                        setDeleteMessage('');
                        setEditingEmployee(null);
                      }}
                      disabled={!employee._id && !employee.id}
                      aria-label={`Excluir ${employee.nome}`}
                    >
                      <Trash2 size={15} aria-hidden="true" />
                      <span>Excluir</span>
                    </button>
                  </div>
                </div>
                {confirmingDeleteId === (employee._id ?? employee.id) && (
                  <div className="employee-delete-confirm">
                    <div>
                      <strong>Excluir {employee.nome}?</strong>
                      <p>Essa ação não pode ser desfeita.</p>
                    </div>
                    <div className="employee-delete-actions">
                      <button
                        type="button"
                        className="employee-delete-cancel"
                        onClick={() => setConfirmingDeleteId(null)}
                        disabled={deletingId === confirmingDeleteId}
                      >
                        Cancelar
                      </button>
                      <button
                        type="button"
                        className="employee-delete-confirm-button"
                        onClick={() => void handleDeleteEmployee(employee)}
                        disabled={deletingId === confirmingDeleteId}
                      >
                        {deletingId === confirmingDeleteId ? 'Excluindo…' : 'Confirmar exclusão'}
                      </button>
                    </div>
                    {deleteError && (
                      <p className="employees-error form-feedback" role="alert">
                        {deleteError}
                      </p>
                    )}
                  </div>
                )}
                {editingEmployee &&
                  (editingEmployee._id ?? editingEmployee.id ?? editingEmployee.email) ===
                    (employee._id ?? employee.id ?? employee.email) && (
                    <EmployeeEditForm
                      employee={employee}
                      token={token}
                      onCancel={() => setEditingEmployee(null)}
                      onUpdated={handleEmployeeUpdated}
                    />
                  )}
              </li>
            ))}
          </ul>
        ) : (
          <div className="employees-list-empty" role="status">
            <h3>Nenhum funcionário cadastrado</h3>
            <p>Quando você cadastrar alguém da equipe, essa pessoa aparecerá aqui.</p>
          </div>
        )}

        {totalPages > 1 && (
          <nav className="employees-pagination" aria-label="Paginação dos funcionários">
            <button
              type="button"
              onClick={() => setPage((current) => current - 1)}
              disabled={page <= 1 || loadingEmployees}
            >
              <ChevronLeft size={16} aria-hidden="true" />
              Anterior
            </button>
            <span>Página {page} de {totalPages}</span>
            <button
              type="button"
              onClick={() => setPage((current) => current + 1)}
              disabled={page >= totalPages || loadingEmployees}
            >
              Próxima
              <ChevronRight size={16} aria-hidden="true" />
            </button>
          </nav>
        )}
      </section>
    </section>
  );
}
