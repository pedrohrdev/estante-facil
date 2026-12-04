import { useState, type FormEvent } from 'react';
import { UserPlus } from 'lucide-react';
import { ApiError, createEmployee, type Employee } from '../lib/api';
import './EmployeesPanel.css';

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
    </section>
  );
}
