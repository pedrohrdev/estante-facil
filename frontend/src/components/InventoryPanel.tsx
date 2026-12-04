import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  ArrowDownToLine,
  ArrowUpFromLine,
  BookOpen,
  Boxes,
  CircleOff,
  PackageCheck,
  RefreshCw,
} from 'lucide-react';
import {
  adjustInventory,
  listInventory,
  type InventoryBook,
} from '../lib/api';
import './InventoryPanel.css';

type InventoryFilter = 'all' | 'low' | 'empty';
type InventoryAction = 'entry' | 'removal';

const LOW_STOCK_LIMIT = 5;

interface InventoryPanelProps {
  token: string;
}

export function InventoryPanel({ token }: InventoryPanelProps) {
  const [books, setBooks] = useState<InventoryBook[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<InventoryFilter>('all');
  const [editing, setEditing] = useState<{
    bookId: string;
    action: InventoryAction;
  } | null>(null);
  const [quantity, setQuantity] = useState('1');
  const [savingBookId, setSavingBookId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState('');
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    async function loadInventory() {
      setLoading(true);
      setError('');

      try {
        const response = await listInventory(token, controller.signal);
        if (active) setBooks(response);
      } catch (requestError) {
        if (!active) return;
        setError(
          requestError instanceof Error
            ? requestError.message
            : 'Não foi possível carregar o estoque.',
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadInventory();
    return () => {
      active = false;
      controller.abort();
    };
  }, [reloadCount, token]);

  const summary = useMemo(
    () =>
      books.reduce(
        (totals, book) => {
          totals.units += book.estoque;
          if (book.estoque === 0) totals.empty += 1;
          else if (book.estoque <= LOW_STOCK_LIMIT) totals.low += 1;
          return totals;
        },
        { units: 0, low: 0, empty: 0 },
      ),
    [books],
  );

  const visibleBooks = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase('pt-BR');
    return books.filter((book) => {
      const matchesSearch = book.titulo
        .toLocaleLowerCase('pt-BR')
        .includes(normalizedSearch);
      const matchesFilter =
        filter === 'all' ||
        (filter === 'low' &&
          book.estoque > 0 &&
          book.estoque <= LOW_STOCK_LIMIT) ||
        (filter === 'empty' && book.estoque === 0);
      return matchesSearch && matchesFilter;
    });
  }, [books, filter, search]);

  async function handleAdjustment(
    event: FormEvent<HTMLFormElement>,
    book: InventoryBook,
  ) {
    event.preventDefault();
    const amount = Number(quantity);
    if (!editing || !Number.isInteger(amount) || amount < 1) return;

    setSavingBookId(book._id);
    setError('');
    setFeedback('');

    try {
      const response = await adjustInventory(
        token,
        book._id,
        amount,
        editing.action,
      );
      setBooks((current) =>
        current.map((item) =>
          item._id === response.livro._id ? response.livro : item,
        ),
      );
      setFeedback(response.message);
      setEditing(null);
      setQuantity('1');
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'Não foi possível atualizar o estoque.',
      );
    } finally {
      setSavingBookId(null);
    }
  }

  function openAdjustment(book: InventoryBook, action: InventoryAction) {
    setEditing({ bookId: book._id, action });
    setQuantity('1');
    setError('');
    setFeedback('');
  }

  return (
    <section className="inventory-page" aria-labelledby="inventory-title">
      <header className="inventory-heading">
        <div>
          <h1 id="inventory-title">Estoque</h1>
          <p>Acompanhe as quantidades e registre movimentações.</p>
        </div>
        <button
          type="button"
          className="inventory-refresh"
          onClick={() => setReloadCount((current) => current + 1)}
          disabled={loading}
        >
          <RefreshCw size={16} aria-hidden="true" />
          Atualizar
        </button>
      </header>

      <div className="inventory-summary" aria-label="Resumo do estoque">
        <article className="inventory-summary-card">
          <span className="inventory-summary-icon"><BookOpen size={19} /></span>
          <div>
            <p>Total de títulos</p>
            <strong>{books.length.toLocaleString('pt-BR')}</strong>
          </div>
        </article>
        <article className="inventory-summary-card">
          <span className="inventory-summary-icon inventory-icon-green"><Boxes size={19} /></span>
          <div>
            <p>Unidades em estoque</p>
            <strong>{summary.units.toLocaleString('pt-BR')}</strong>
          </div>
        </article>
        <article className="inventory-summary-card">
          <span className="inventory-summary-icon inventory-icon-amber"><AlertTriangle size={19} /></span>
          <div>
            <p>Estoque baixo</p>
            <strong>{summary.low.toLocaleString('pt-BR')}</strong>
          </div>
        </article>
        <article className="inventory-summary-card">
          <span className="inventory-summary-icon inventory-icon-red"><CircleOff size={19} /></span>
          <div>
            <p>Sem estoque</p>
            <strong>{summary.empty.toLocaleString('pt-BR')}</strong>
          </div>
        </article>
      </div>

      <section className="inventory-list" aria-labelledby="inventory-list-title">
        <div className="inventory-toolbar">
          <div>
            <h2 id="inventory-list-title">Inventário</h2>
            <p>Estoque baixo: até {LOW_STOCK_LIMIT} unidades.</p>
          </div>
          <label className="inventory-search">
            <span className="visually-hidden">Buscar livro pelo título</span>
            <BookOpen size={16} aria-hidden="true" />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Buscar título..."
            />
          </label>
        </div>

        <div className="inventory-tabs" role="group" aria-label="Filtrar inventário">
          {([
            ['all', 'Todos os livros', books.length],
            ['low', 'Estoque baixo', summary.low],
            ['empty', 'Sem estoque', summary.empty],
          ] as const).map(([value, label, count]) => (
            <button
              key={value}
              type="button"
              className={filter === value ? 'is-selected' : ''}
              aria-pressed={filter === value}
              onClick={() => setFilter(value)}
            >
              {label}<span>{count}</span>
            </button>
          ))}
        </div>

        {feedback && (
          <p className="inventory-feedback" role="status">{feedback}</p>
        )}
        {error && (
          <div className="inventory-error" role="alert">
            <p>{error}</p>
            <button type="button" onClick={() => setReloadCount((current) => current + 1)}>
              Tentar novamente
            </button>
          </div>
        )}

        <div className="inventory-table-scroll">
          <table className="inventory-table">
            <thead>
              <tr>
                <th scope="col">Livro</th>
                <th scope="col">Unidades</th>
                <th scope="col">Situação</th>
                <th scope="col"><span className="visually-hidden">Ações</span></th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 5 }, (_, index) => (
                  <tr key={`loading-${index}`} aria-hidden="true">
                    <td colSpan={4}><span className="inventory-skeleton" /></td>
                  </tr>
                ))
              ) : visibleBooks.length > 0 ? (
                visibleBooks.map((book) => {
                  const isEditing = editing?.bookId === book._id;
                  const isSaving = savingBookId === book._id;
                  const status =
                    book.estoque === 0
                      ? 'Sem estoque'
                      : book.estoque <= LOW_STOCK_LIMIT
                        ? 'Estoque baixo'
                        : 'Disponível';

                  return (
                    <tr key={book._id}>
                      <td className="inventory-book-title">{book.titulo}</td>
                      <td className="inventory-units">{book.estoque}</td>
                      <td>
                        <span
                          className={`inventory-status ${
                            book.estoque === 0
                              ? 'is-empty'
                              : book.estoque <= LOW_STOCK_LIMIT
                                ? 'is-low'
                                : 'is-available'
                          }`}
                        >
                          <span aria-hidden="true" />
                          {status}
                        </span>
                      </td>
                      <td className="inventory-actions-cell">
                        {isEditing ? (
                          <form
                            className="inventory-adjust-form"
                            onSubmit={(event) => void handleAdjustment(event, book)}
                          >
                            <label>
                              <span className="visually-hidden">Quantidade de unidades</span>
                              <input
                                type="number"
                                min="1"
                                step="1"
                                required
                                value={quantity}
                                onChange={(event) => setQuantity(event.target.value)}
                                disabled={isSaving}
                                autoFocus
                              />
                            </label>
                            <button type="submit" disabled={isSaving}>
                              {isSaving ? 'Salvando…' : 'Confirmar'}
                            </button>
                            <button
                              type="button"
                              className="inventory-cancel"
                              onClick={() => setEditing(null)}
                              disabled={isSaving}
                            >
                              Cancelar
                            </button>
                          </form>
                        ) : (
                          <div className="inventory-row-actions">
                            <button
                              type="button"
                              onClick={() => openAdjustment(book, 'entry')}
                              aria-label={`Adicionar unidades de ${book.titulo}`}
                            >
                              <ArrowDownToLine size={15} aria-hidden="true" />
                              Entrada
                            </button>
                            <button
                              type="button"
                              onClick={() => openAdjustment(book, 'removal')}
                              disabled={book.estoque === 0}
                              aria-label={`Retirar unidades de ${book.titulo}`}
                            >
                              <ArrowUpFromLine size={15} aria-hidden="true" />
                              Saída
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              ) : !error ? (
                <tr>
                  <td className="inventory-empty" colSpan={4}>
                    <PackageCheck size={23} aria-hidden="true" />
                    <strong>Nenhum livro encontrado</strong>
                    <span>Ajuste a busca ou escolha outro filtro.</span>
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
        <p className="inventory-result-count" aria-live="polite">
          Mostrando {visibleBooks.length} de {books.length} títulos
        </p>
      </section>
    </section>
  );
}
