import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  ArrowUpRight,
  BookOpen,
  Boxes,
  ClipboardList,
  LayoutGrid,
  List,
  LogOut,
  Search,
  ShoppingBag,
  SlidersHorizontal,
  UserPlus,
  Users,
} from 'lucide-react';
import { AuthScreen } from './components/AuthScreen';
import { BookCard } from './components/BookCard';
import { Brand } from './components/Brand';
import { CartDrawer } from './components/CartDrawer';
import { CustomersPanel } from './components/CustomersPanel';
import { EmployeesPanel } from './components/EmployeesPanel';
import { InventoryPanel } from './components/InventoryPanel';
import { OrdersPanel } from './components/OrdersPanel';
import { profileFromToken } from './lib/auth';
import {
  calculateCart,
  createOrder,
  listBooks,
  SESSION_EXPIRED_EVENT,
  type Book,
  type CartCalculation,
  type SortField,
  type UserProfile,
} from './lib/api';
import './App.css';

interface CartLine {
  book: Book;
  quantity: number;
}

interface Filters {
  search: string;
  category: string;
  sortBy: SortField;
  order: 'asc' | 'desc';
  page: number;
}

interface CartCalculationState {
  key: string;
  loading: boolean;
  calculation?: CartCalculation;
  error?: string;
}

const CART_STORAGE_KEY = 'estante-facil-cart';

function readCart(): CartLine[] {
  try {
    const saved = localStorage.getItem(CART_STORAGE_KEY);
    if (!saved) return [];

    const parsed: unknown = JSON.parse(saved);
    if (!Array.isArray(parsed)) return [];

    return parsed.filter(
      (line): line is CartLine =>
        typeof line === 'object' &&
        line !== null &&
        'book' in line &&
        'quantity' in line &&
        typeof line.quantity === 'number' &&
        Number.isInteger(line.quantity) &&
        line.quantity > 0,
    );
  } catch {
    return [];
  }
}

function App() {
  const [token, setToken] = useState(() => sessionStorage.getItem('estante-token'));
  const [email, setEmail] = useState(() => sessionStorage.getItem('estante-email') ?? '');
  const [authNotice, setAuthNotice] = useState('');
  const [profile, setProfile] = useState<UserProfile | null>(() => {
    const savedToken = sessionStorage.getItem('estante-token');
    return savedToken ? profileFromToken(savedToken) : null;
  });
  const [activeView, setActiveView] = useState<
    'catalog' | 'orders' | 'employees' | 'inventory' | 'customers'
  >('catalog');
  const [catalogView, setCatalogView] = useState<'grid' | 'list'>('grid');
  const [ordersRefreshKey, setOrdersRefreshKey] = useState(0);
  const [books, setBooks] = useState<Book[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [pagination, setPagination] = useState({
    paginaAtual: 1,
    itensPorPagina: 12,
    totalLivros: 0,
    totalPaginas: 0,
  });
  const [filters, setFilters] = useState<Filters>({
    search: '',
    category: '',
    sortBy: 'titulo',
    order: 'asc',
    page: 1,
  });
  const [searchDraft, setSearchDraft] = useState('');
  const [loadingBooks, setLoadingBooks] = useState(false);
  const [catalogError, setCatalogError] = useState('');
  const [reloadCount, setReloadCount] = useState(0);
  const [cart, setCart] = useState<CartLine[]>(readCart);
  const [cartCalculationState, setCartCalculationState] = useState<CartCalculationState | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [notice, setNotice] = useState('');
  const searchInputRef = useRef<HTMLInputElement>(null);
  const cartItemsPayload = useMemo(
    () => cart.map(({ book, quantity }) => ({ livroId: book._id, quantidade: quantity })),
    [cart],
  );
  const cartCalculationKey = JSON.stringify(cartItemsPayload);
  const currentCartCalculation =
    cartCalculationState?.key === cartCalculationKey ? cartCalculationState : null;
  const cartCalculation = currentCartCalculation?.calculation ?? null;
  const cartCalculationError = currentCartCalculation?.error ?? '';
  const calculatingCart =
    cart.length > 0 &&
    Boolean(token) &&
    (!currentCartCalculation || currentCartCalculation.loading);

  const handleLogout = useCallback(() => {
    sessionStorage.removeItem('estante-token');
    sessionStorage.removeItem('estante-email');
    setToken(null);
    setEmail('');
    setAuthNotice('');
    setProfile(null);
    setActiveView('catalog');
    setBooks([]);
    setCart([]);
    setCategories([]);
    setSearchDraft('');
    setFilters({ search: '', category: '', sortBy: 'titulo', order: 'asc', page: 1 });
  }, []);

  useEffect(() => {
    if (cart.length > 0) {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } else {
      localStorage.removeItem(CART_STORAGE_KEY);
    }
  }, [cart]);

  useEffect(() => {
    if (!token) {
      return;
    }

    const controller = new AbortController();
    let active = true;

    async function loadCatalog() {
      setLoadingBooks(true);
      setCatalogError('');

      try {
        const response = await listBooks(token!, filters, controller.signal);
        if (!active) return;

        setBooks(response.livros);
        setPagination(response.paginacao);
        if (!filters.category) {
          setCategories((current) =>
            Array.from(new Set([...current, ...response.livros.map((book) => book.categoria)])),
          );
        }
      } catch (error) {
        if (!active) return;

        setCatalogError(error instanceof Error ? error.message : 'Não foi possível carregar os livros.');
      } finally {
        if (active) setLoadingBooks(false);
      }
    }

    void loadCatalog();
    return () => {
      active = false;
      controller.abort();
    };
  }, [token, profile, filters, reloadCount, handleLogout]);

  useEffect(() => {
    if (!token || profile === 'dono' || cartItemsPayload.length === 0) return;

    const controller = new AbortController();
    let active = true;

    const timeout = window.setTimeout(async () => {
      setCartCalculationState({ key: cartCalculationKey, loading: true });
      try {
        const response = await calculateCart(token, cartItemsPayload, controller.signal);
        if (active) {
          setCartCalculationState({
            key: cartCalculationKey,
            loading: false,
            calculation: response,
          });
        }
      } catch (error) {
        if (active) {
          setCartCalculationState({
            key: cartCalculationKey,
            loading: false,
            error: error instanceof Error ? error.message : 'Não foi possível calcular a sacola.',
          });
        }
      }
    }, 180);

    return () => {
      active = false;
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [cartItemsPayload, cartCalculationKey, profile, token]);

  useEffect(() => {
    if (!notice) return;
    const timeout = window.setTimeout(() => setNotice(''), 3500);
    return () => window.clearTimeout(timeout);
  }, [notice]);

  useEffect(() => {
    const search = searchDraft.trim();
    if (search === filters.search) return;

    const timeout = window.setTimeout(() => {
      setFilters((current) =>
        current.search === search ? current : { ...current, search, page: 1 },
      );
    }, 350);
    return () => window.clearTimeout(timeout);
  }, [filters.search, searchDraft]);

  function handleLogin(newToken: string, userEmail: string) {
    sessionStorage.setItem('estante-token', newToken);
    sessionStorage.setItem('estante-email', userEmail);
    setToken(newToken);
    setEmail(userEmail);
    setAuthNotice('');
    const newProfile = profileFromToken(newToken);
    setProfile(newProfile);
    setActiveView('catalog');
  }

  useEffect(() => {
    function handleSessionExpired(event: Event) {
      const { token: expiredToken, message } =
        (event as CustomEvent<{ token?: string; message?: string }>).detail ?? {};
      if (!expiredToken || sessionStorage.getItem('estante-token') !== expiredToken) {
        return;
      }

      handleLogout();
      setAuthNotice(message || 'Sua sessão expirou ou deixou de ser válida.');
    }

    window.addEventListener(SESSION_EXPIRED_EVENT, handleSessionExpired);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, handleSessionExpired);
  }, [handleLogout]);

  function addToCart(book: Book) {
    const currentQuantity = cart.find((line) => line.book._id === book._id)?.quantity ?? 0;
    if (currentQuantity >= book.estoque) {
      setNotice(book.estoque > 0 ? 'Você já adicionou todas as unidades disponíveis.' : 'Este livro está esgotado.');
      return;
    }

    setCart((current) => {
      const existing = current.find((line) => line.book._id === book._id);
      if (existing) {
        return current.map((line) =>
          line.book._id === book._id ? { ...line, quantity: line.quantity + 1 } : line,
        );
      }
      return [...current, { book, quantity: 1 }];
    });
    setNotice('Adicionado à sacola.');
  }

  function updateQuantity(bookId: string, quantity: number) {
    if (quantity < 1) {
      setCart((current) => current.filter((line) => line.book._id !== bookId));
      return;
    }
    if (quantity > 99) {
      setNotice('O limite por livro é de 99 unidades.');
      return;
    }
    setCart((current) =>
      current.map((line) => (line.book._id === bookId ? { ...line, quantity } : line)),
    );
  }

  async function submitOrder() {
    if (!token || cartItemsPayload.length === 0) return;

    try {
      const latestCalculation = await calculateCart(token, cartItemsPayload);
      setCartCalculationState({
        key: cartCalculationKey,
        loading: false,
        calculation: latestCalculation,
      });

      if (!latestCalculation.valido) {
        setCartCalculationState({
          key: cartCalculationKey,
          loading: false,
          calculation: latestCalculation,
          error: 'Revise a disponibilidade dos livros antes de confirmar.',
        });
        return;
      }

      const order = await createOrder(token, cartItemsPayload);
      setCart([]);
      setCartOpen(false);
      setOrdersRefreshKey((current) => current + 1);
      setNotice(`Pedido criado${order._id ? `: ${order._id.slice(-6)}` : ''}.`);
    } catch (error) {
      setCartCalculationState({
        key: cartCalculationKey,
        loading: false,
        calculation:
          cartCalculationState?.key === cartCalculationKey
            ? cartCalculationState.calculation
            : undefined,
        error: error instanceof Error ? error.message : 'Não foi possível criar o pedido.',
      });
    }
  }

  const cartCount = useMemo(() => cart.reduce((total, line) => total + line.quantity, 0), [cart]);

  if (!token) {
    return <AuthScreen onLogin={handleLogin} notice={authNotice} />;
  }

  const allCategories = Array.from(new Set([...categories, ...books.map((book) => book.categoria)]));

  function setCategory(category: string) {
    setFilters((current) => ({ ...current, category, page: 1 }));
  }

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFilters((current) => ({ ...current, search: searchDraft.trim(), page: 1 }));
  }

  const canManageEmployees = profile === 'admin' || profile === 'dono';
  const canManageInventory = profile === 'admin' || profile === 'funcionario';
  const canViewOrders =
    profile === 'cliente' || profile === 'admin' || profile === 'funcionario';
  const profileLabel =
    profile === 'dono'
      ? 'Dono'
      : profile === 'admin'
        ? 'Administrador'
        : profile === 'funcionario'
          ? 'Funcionário'
          : 'Cliente';
  const currentViewTitle =
    activeView === 'customers'
      ? 'Clientes'
      : activeView === 'inventory'
      ? 'Estoque'
      : activeView === 'employees'
        ? 'Funcionários'
        : activeView === 'orders'
          ? profile === 'cliente'
            ? 'Meus pedidos'
            : 'Pedidos'
          : 'Catálogo';

  return (
    <div className="storefront app-shell">
      <aside className="app-sidebar">
        <div className="sidebar-brand">
          <Brand
            onClick={(event) => {
              event.preventDefault();
              setActiveView('catalog');
            }}
          />
        </div>
        <p className="sidebar-section-label">Livraria</p>
        <nav className="sidebar-navigation" aria-label="Navegação principal">
          <button
            type="button"
            className={`sidebar-link ${activeView === 'catalog' ? 'is-active' : ''}`}
            onClick={() => setActiveView('catalog')}
            aria-current={activeView === 'catalog' ? 'page' : undefined}
          >
            <BookOpen size={17} aria-hidden="true" />
            <span>Catálogo</span>
          </button>
          {canViewOrders && (
            <button
              type="button"
              className={`sidebar-link ${activeView === 'orders' ? 'is-active' : ''}`}
              onClick={() => setActiveView('orders')}
              aria-current={activeView === 'orders' ? 'page' : undefined}
            >
              <ClipboardList size={17} aria-hidden="true" />
              <span>{profile === 'cliente' ? 'Meus pedidos' : 'Pedidos'}</span>
            </button>
          )}
          {canManageInventory && (
            <>
              <p className="sidebar-section-label sidebar-section-spaced">Gestão</p>
              <button
                type="button"
                className={`sidebar-link ${activeView === 'inventory' ? 'is-active' : ''}`}
                onClick={() => setActiveView('inventory')}
                aria-current={activeView === 'inventory' ? 'page' : undefined}
              >
                <Boxes size={17} aria-hidden="true" />
                <span>Estoque</span>
              </button>
            </>
          )}
          {canManageEmployees && (
            <>
              {!canManageInventory && (
                <p className="sidebar-section-label sidebar-section-spaced">Gestão</p>
              )}
              <button
                type="button"
                className={`sidebar-link ${activeView === 'customers' ? 'is-active' : ''}`}
                onClick={() => setActiveView('customers')}
                aria-current={activeView === 'customers' ? 'page' : undefined}
              >
                <Users size={17} aria-hidden="true" />
                <span>Clientes</span>
              </button>
              <button
                type="button"
                className={`sidebar-link ${activeView === 'employees' ? 'is-active' : ''}`}
                onClick={() => setActiveView('employees')}
                aria-current={activeView === 'employees' ? 'page' : undefined}
              >
                <UserPlus size={17} aria-hidden="true" />
                <span>Funcionários</span>
              </button>
            </>
          )}
        </nav>
        <div className="sidebar-account">
          <span className="sidebar-avatar" aria-hidden="true">
            {email.charAt(0).toLocaleUpperCase('pt-BR') || 'U'}
          </span>
          <div className="sidebar-account-info">
            <strong title={email}>{email}</strong>
            <span>{profileLabel}</span>
          </div>
          <button
            type="button"
            className="sidebar-logout"
            onClick={handleLogout}
            aria-label="Sair da conta"
            title="Sair"
          >
            <LogOut size={17} aria-hidden="true" />
          </button>
        </div>
      </aside>

      <div className="app-workspace">
        <header className="store-header">
          {activeView === 'catalog' ? (
            <form className="search-form topbar-search" onSubmit={submitSearch}>
              <label className="visually-hidden" htmlFor="book-search">
                Buscar por título ou autor
              </label>
              <Search size={18} aria-hidden="true" />
              <input
                id="book-search"
                ref={searchInputRef}
                type="search"
                value={searchDraft}
                onChange={(event) => setSearchDraft(event.target.value)}
                placeholder="Buscar livros..."
              />
              <button type="submit" aria-label="Buscar livros">
                <span>Buscar</span>
                <Search className="topbar-search-action-icon" size={15} aria-hidden="true" />
              </button>
            </form>
          ) : (
            <h2 className="workspace-title">{currentViewTitle}</h2>
          )}
          <div className="header-actions">
            <span className="header-profile-label">{profileLabel}</span>
            {profile !== 'dono' && activeView === 'catalog' && (
              <button
                type="button"
                className="bag-button"
                onClick={() => setCartOpen(true)}
                aria-label={`Abrir sacola, ${cartCount} ${cartCount === 1 ? 'item' : 'itens'}`}
              >
                <ShoppingBag size={18} strokeWidth={1.7} aria-hidden="true" />
                <span>Sacola</span>
                <span className="bag-count">{cartCount}</span>
              </button>
            )}
          </div>
        </header>

        <main id="catalogo" className="catalog-main">
        {activeView === 'inventory' && canManageInventory ? (
          <InventoryPanel token={token} />
        ) : activeView === 'orders' ? (
          <OrdersPanel
            token={token}
            profile={profile}
            refreshKey={ordersRefreshKey}
            onBackToCatalog={() => setActiveView('catalog')}
          />
        ) : activeView === 'employees' && canManageEmployees ? (
          <EmployeesPanel token={token} />
        ) : activeView === 'customers' && canManageEmployees ? (
          <CustomersPanel token={token} />
        ) : (
          <>
            <section className="catalog-intro" aria-labelledby="catalog-title">
              <div>
                <p className="eyebrow">
                  {canManageEmployees ? 'GESTÃO DA LIVRARIA' : 'ESTANTE FÁCIL'}
                </p>
                <h1 id="catalog-title">
                  {canManageEmployees ? 'Catálogo' : 'Livros'}
                  <span>.</span>
                </h1>
                <p className="intro-copy">
                  {canManageEmployees
                    ? 'Consulte títulos, preços e disponibilidade.'
                    : 'Para cada momento, uma nova leitura.'}
                </p>
              </div>
              {!canManageEmployees && (
                <p className="intro-aside">Uma página de cada vez.</p>
              )}
            </section>

            <section id="categorias" className="category-strip" aria-label="Categorias de livros">
              <button
                type="button"
                className={`category-tile ${filters.category === '' ? 'is-selected' : ''}`}
                aria-pressed={filters.category === ''}
                onClick={() => setCategory('')}
              >
                <span>Todos os livros</span>
                <ArrowUpRight size={16} />
              </button>
              {allCategories.map((category, index) => (
                <button
                  type="button"
                  key={category}
                  className={`category-tile category-tile-${index % 4} ${filters.category === category ? 'is-selected' : ''}`}
                  aria-pressed={filters.category === category}
                  onClick={() => setCategory(category)}
                >
                  <span>{category}</span>
                </button>
              ))}
              {allCategories.length === 0 && !loadingBooks && (
                <p className="category-hint">As categorias aparecem conforme o catálogo é carregado.</p>
              )}
            </section>

            <section className="catalog-toolbar" aria-label="Filtros do catálogo">
              <div className="toolbar-title">
                <span>Todos os livros</span>
                <span className="result-count">
                  {pagination.totalLivros} {pagination.totalLivros === 1 ? 'livro' : 'livros'}
                </span>
              </div>
              <label className="sort-control">
                <SlidersHorizontal size={17} aria-hidden="true" />
                <span className="visually-hidden">Ordenar livros por</span>
                <select
                  value={filters.sortBy}
                  onChange={(event) =>
                    setFilters((current) => ({
                      ...current,
                      sortBy: event.target.value as SortField,
                      page: 1,
                    }))
                  }
                >
                  <option value="titulo">Título</option>
                  <option value="autor">Autor</option>
                  <option value="categoria">Categoria</option>
                  <option value="anoEdicao">Ano de edição</option>
                </select>
                <button
                  type="button"
                  className="sort-direction"
                  onClick={() =>
                    setFilters((current) => ({
                      ...current,
                      order: current.order === 'asc' ? 'desc' : 'asc',
                      page: 1,
                    }))
                  }
                  aria-label={filters.order === 'asc' ? 'Ordem crescente; alterar para decrescente' : 'Ordem decrescente; alterar para crescente'}
                  title={filters.order === 'asc' ? 'Ordem crescente' : 'Ordem decrescente'}
                >
                  {filters.order === 'asc' ? 'A–Z' : 'Z–A'}
                </button>
              </label>
              <div className="catalog-view-toggle" role="group" aria-label="Visualização do catálogo">
                <button
                  type="button"
                  className={catalogView === 'list' ? 'is-selected' : ''}
                  onClick={() => setCatalogView('list')}
                  aria-label="Visualizar em lista"
                  aria-pressed={catalogView === 'list'}
                >
                  <List size={16} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className={catalogView === 'grid' ? 'is-selected' : ''}
                  onClick={() => setCatalogView('grid')}
                  aria-label="Visualizar em cartões"
                  aria-pressed={catalogView === 'grid'}
                >
                  <LayoutGrid size={16} aria-hidden="true" />
                </button>
              </div>
            </section>

        {catalogError && (
          <div className="feedback feedback-error" role="alert">
            <p>{catalogError}</p>
            <button type="button" onClick={() => setReloadCount((count) => count + 1)}>Tentar novamente</button>
          </div>
        )}

        {loadingBooks ? (
          <div className={`book-grid ${catalogView === 'list' ? 'book-grid-list' : ''}`} aria-busy="true" aria-label="Carregando livros">
            {Array.from({ length: 8 }, (_, index) => (
              <div className="book-skeleton" key={index}>
                <div className="skeleton-cover" />
                <div className="skeleton-line" />
                <div className="skeleton-line short" />
              </div>
            ))}
          </div>
        ) : books.length > 0 ? (
          <div className={`book-grid ${catalogView === 'list' ? 'book-grid-list' : ''}`}>
            {books.map((book, index) => (
              <BookCard
                key={book._id}
                book={book}
                index={index}
                onAdd={addToCart}
                canAddToCart={profile !== 'dono'}
              />
            ))}
          </div>
        ) : !catalogError ? (
          <div className="empty-catalog" role="status">
            <span className="empty-mark"><BookOpen size={23} strokeWidth={1.6} /></span>
            <h2>Nenhum livro por aqui ainda.</h2>
            <p>Tente outra busca ou escolha uma categoria diferente.</p>
            {(filters.search || filters.category) && (
              <button
                type="button"
                className="text-button"
                onClick={() => {
                  setSearchDraft('');
                  setFilters((current) => ({ ...current, search: '', category: '', page: 1 }));
                }}
              >
                Limpar filtros
              </button>
            )}
          </div>
        ) : null}

        {pagination.totalPaginas > 1 && (
          <nav className="pagination" aria-label="Paginação do catálogo">
            <button
              type="button"
              onClick={() => setFilters((current) => ({ ...current, page: current.page - 1 }))}
              disabled={filters.page <= 1 || loadingBooks}
            >
              Anterior
            </button>
            <span>Página {pagination.paginaAtual} de {pagination.totalPaginas}</span>
            <button
              type="button"
              onClick={() => setFilters((current) => ({ ...current, page: current.page + 1 }))}
              disabled={filters.page >= pagination.totalPaginas || loadingBooks}
            >
              Próxima
            </button>
          </nav>
        )}
          </>
        )}

        </main>
        <footer className="store-footer">
          <span>Estante Fácil</span>
          <span>Uma boa história sempre encontra espaço.</span>
        </footer>
      </div>

      {notice && <div className="toast" role="status">{notice}</div>}

      {profile !== 'dono' && (
        <CartDrawer
          isOpen={cartOpen}
          items={cart}
          calculation={cartCalculation}
          calculationError={cartCalculationError}
          calculating={calculatingCart}
          onClose={() => setCartOpen(false)}
          onUpdateQuantity={updateQuantity}
          onRemove={(bookId) => setCart((current) => current.filter((line) => line.book._id !== bookId))}
          onCheckout={submitOrder}
        />
      )}
    </div>
  );
}

export default App;
