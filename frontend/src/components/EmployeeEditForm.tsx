import { useState, type FormEvent } from 'react';
import { ApiError, updateEmployee, type Employee } from '../lib/api';

interface EmployeeEditFormProps {
  employee: Employee;
  token: string;
  onCancel: () => void;
  onUpdated: (message: string) => void;
}

export function EmployeeEditForm({
  employee,
  token,
  onCancel,
  onUpdated,
}: EmployeeEditFormProps) {
  const [nome, setNome] = useState(employee.nome);
  const [email, setEmail] = useState(employee.email);
  const [senha, setSenha] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const employeeId = employee._id ?? employee.id;
    if (!employeeId) {
      setError('Não foi possível identificar este funcionário para atualizar.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const changes = {
        nome,
        email,
        ...(senha ? { senha } : {}),
      };
      const response = await updateEmployee(token, employeeId, changes);
      onUpdated(response.message);
    } catch (requestError) {
      setError(
        requestError instanceof ApiError
          ? `${requestError.message} (HTTP ${requestError.status})`
          : requestError instanceof Error
            ? requestError.message
            : 'Não foi possível atualizar o funcionário.',
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <form className="employee-edit-form" onSubmit={handleSubmit}>
      <label className="form-field" htmlFor={`employee-edit-name-${employee._id ?? employee.id}`}>
        Nome
        <input
          id={`employee-edit-name-${employee._id ?? employee.id}`}
          name="nome"
          type="text"
          autoComplete="name"
          value={nome}
          onChange={(event) => setNome(event.target.value)}
          required
        />
      </label>

      <label className="form-field" htmlFor={`employee-edit-email-${employee._id ?? employee.id}`}>
        E-mail
        <input
          id={`employee-edit-email-${employee._id ?? employee.id}`}
          name="email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />
      </label>

      <label className="form-field" htmlFor={`employee-edit-password-${employee._id ?? employee.id}`}>
        Nova senha <span>(opcional)</span>
        <input
          id={`employee-edit-password-${employee._id ?? employee.id}`}
          name="senha"
          type="password"
          autoComplete="new-password"
          value={senha}
          onChange={(event) => setSenha(event.target.value)}
        />
        <small>Deixe em branco para manter a senha atual.</small>
      </label>

      {error && (
        <p className="form-feedback employees-error" role="alert">
          {error}
        </p>
      )}

      <div className="employee-edit-actions">
        <button className="primary-button" type="submit" disabled={loading}>
          {loading ? 'Salvando…' : 'Salvar alterações'}
        </button>
        <button className="employee-edit-cancel" type="button" onClick={onCancel} disabled={loading}>
          Cancelar
        </button>
      </div>
    </form>
  );
}
