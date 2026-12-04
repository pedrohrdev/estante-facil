import { useState, type FormEvent } from 'react';
import { ArrowRight, BookOpen, Check } from 'lucide-react';
import { ApiError, login, register } from '../lib/api';
import { Brand } from './Brand';

interface AuthScreenProps {
  onLogin: (token: string, email: string) => void;
  notice?: string;
}

type AuthMode = 'login' | 'register';

export function AuthScreen({ onLogin, notice }: AuthScreenProps) {
  const [mode, setMode] = useState<AuthMode>('login');
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      if (mode === 'register') {
        const result = await register(nome.trim(), email.trim(), senha);
        setMode('login');
        setSuccess(result.message || 'Conta criada. Entre para explorar os livros.');
        setSenha('');
      } else {
        const result = await login(email.trim(), senha);
        if (!result.token) {
          throw new Error('A API não retornou um token de acesso.');
        }
        onLogin(result.token, email.trim());
      }
    } catch (requestError) {
      if (requestError instanceof ApiError && requestError.status === 409) {
        setError('Este e-mail já está cadastrado. Tente entrar na sua conta.');
      } else {
        setError(
          requestError instanceof Error
            ? requestError.message
            : 'Não foi possível concluir a solicitação.',
        );
      }
    } finally {
      setLoading(false);
    }
  }

  function changeMode(nextMode: AuthMode) {
    setMode(nextMode);
    setError('');
    setSuccess('');
  }

  return (
    <div className="auth-page">
      <div className="announcement">
        <span>Estante Fácil</span>
        <span>Histórias para acompanhar você</span>
        <span className="announcement-account">Um lugar para cada leitura</span>
      </div>

      <header className="auth-header">
        <Brand />
        <span className="auth-header-note">Livros para chamar de seus</span>
      </header>

      <main className="welcome-layout">
        <section className="welcome-copy">
          <p className="eyebrow">HISTÓRIAS QUE FICAM COM VOCÊ</p>
          <h1>O próximo capítulo começa aqui.</h1>
          <p className="welcome-description">
            Entre para descobrir livros que combinam com o seu momento.
          </p>
          <div className="welcome-footnote">
            <span className="footnote-icon"><Check size={15} /></span>
            <span>Uma estante feita para acompanhar suas próximas leituras.</span>
          </div>
        </section>

        <section className="auth-column" aria-label="Acesso à Estante Fácil">
          <div className="book-stack" aria-hidden="true">
            <div className="stack-book stack-book-yellow">
              <span>ENTRE<br />PÁGINAS</span>
              <BookOpen size={24} strokeWidth={1.4} />
            </div>
            <div className="stack-book stack-book-green">
              <span>O prazer<br />de ler.</span>
              <span className="stack-ornament">⌒</span>
              <small>uma página de cada vez</small>
            </div>
            <div className="stack-book stack-book-rose">
              <span>Histórias<br />que ficam.</span>
              <BookOpen size={21} strokeWidth={1.5} />
            </div>
          </div>

          <form className="auth-form" onSubmit={handleSubmit}>
            <div className="auth-form-heading">
              <p className="eyebrow">{mode === 'login' ? 'BEM-VINDO DE VOLTA' : 'COMECE SUA HISTÓRIA'}</p>
              <h2>{mode === 'login' ? 'Entre na sua conta.' : 'Crie sua conta.'}</h2>
              <p>
                {mode === 'login'
                  ? 'Acesse sua estante e continue de onde parou.'
                  : 'Cadastre-se para conhecer nosso catálogo.'}
              </p>
            </div>

            {mode === 'register' && (
              <label className="form-field">
                <span>Nome</span>
                <input
                  type="text"
                  name="nome"
                  autoComplete="name"
                  minLength={2}
                  maxLength={100}
                  required
                  value={nome}
                  onChange={(event) => setNome(event.target.value)}
                />
              </label>
            )}
            <label className="form-field">
              <span>E-mail</span>
              <input
                type="email"
                name="email"
                autoComplete="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </label>
            <label className="form-field">
              <span>Senha</span>
              <input
                type="password"
                name="senha"
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                minLength={mode === 'register' ? 8 : undefined}
                maxLength={72}
                required
                value={senha}
                onChange={(event) => setSenha(event.target.value)}
              />
              {mode === 'register' && <small>Use pelo menos 8 caracteres.</small>}
            </label>

            {error && <p className="form-feedback form-error" role="alert">{error}</p>}
            {notice && mode === 'login' && (
              <p className="form-feedback form-error" role="status">{notice}</p>
            )}
            {success && <p className="form-feedback form-success" role="status">{success}</p>}

            <button type="submit" className="primary-button auth-submit" disabled={loading}>
              <span>{loading ? 'Aguarde...' : mode === 'login' ? 'Entrar para explorar' : 'Criar conta'}</span>
              <ArrowRight size={18} />
            </button>

            <p className="auth-switch">
              {mode === 'login' ? 'Ainda não tem uma conta?' : 'Já tem uma conta?'}
              <button
                type="button"
                onClick={() => changeMode(mode === 'login' ? 'register' : 'login')}
              >
                {mode === 'login' ? 'Criar conta' : 'Entrar'}
              </button>
            </p>
          </form>
        </section>
      </main>

      <footer className="auth-footer">
        <span>Estante Fácil</span>
        <span>Uma boa história sempre encontra espaço.</span>
      </footer>
    </div>
  );
}
