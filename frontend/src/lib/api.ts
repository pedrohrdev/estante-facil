export type DecimalValue = number | string | { $numberDecimal: string };
export type SortField =
  'titulo' | 'autor' | 'categoria' | 'editora' | 'anoEdicao';

export interface Book {
  _id: string;
  titulo: string;
  preco: DecimalValue;
  descricao: string;
  categoria: string;
  editora?: string;
  formato: string;
  paginas?: number;
  anoEdicao?: number;
  dimensao?: string;
  autor: string;
  isbn: string;
  estoque: number;
}

export interface InventoryBook {
  _id: string;
  titulo: string;
  estoque: number;
}

export interface InventoryResponse {
  message: string;
  livro: InventoryBook;
}

export interface BooksResponse {
  message: string;
  livros: Book[];
  paginacao: {
    paginaAtual: number;
    itensPorPagina: number;
    totalLivros: number;
    totalPaginas: number;
  };
}

export interface CartRequestItem {
  livroId: string;
  quantidade: number;
}

export interface CalculatedCartLine {
  livroId: string;
  titulo?: string;
  precoUnitario?: number;
  quantidade: number;
  totalDoItem?: number;
  disponivel: boolean;
  problema?: 'LIVRO_NAO_ENCONTRADO' | 'ESTOQUE_INSUFICIENTE' | string;
}

export interface CartCalculation {
  itens: CalculatedCartLine[];
  subtotal: number;
  total: number;
  valido: boolean;
}

export interface CreatedOrder {
  _id?: string;
  total: number;
}

export type UserProfile = 'cliente' | 'funcionario' | 'admin' | 'dono';
export type OrderStatus =
  'pendente' | 'pago' | 'enviado' | 'entregue' | 'cancelado';

export interface Employee {
  id?: string;
  _id?: string;
  nome: string;
  email: string;
  perfil: 'funcionario';
}

export interface Customer {
  _id: string;
  nome: string;
  email: string;
  perfil: 'cliente';
  ativo: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface CustomersResponse {
  message?: string;
  clientes?: Customer[];
  paginacao?: {
    paginaAtual: number;
    itensPorPagina: number;
    totalClientes: number;
    totalPaginas: number;
  };
}

export interface EmployeesResponse {
  message: string;
  funcionarios: Employee[];
  'pagina\u00e7\u00e3o': {
    paginaAtual: number;
    itensPorPagina: number;
    totalFuncionarios: number;
    totalPaginas: number;
  };
}

export interface CreatedEmployeeResponse {
  message: string;
  funcionario: Employee;
}

export interface OrderItem {
  livro: string;
  titulo: string;
  quantidade: number;
  precoUnitario: number;
}

export interface OrderCustomer {
  _id: string;
  nome: string;
  email: string;
}

export interface Order {
  _id: string;
  cliente: string | OrderCustomer | null;
  itens: OrderItem[];
  status: OrderStatus;
  subtotal: number;
  total: number;
  createdAt: string;
  updatedAt: string;
}

export interface OrdersResponse {
  message: string;
  pedidos: Order[];
  paginacao: {
    paginaAtual: number;
    itensPorPagina: number;
    totalPedidos: number;
    totalPaginas: number;
  };
}

interface RequestOptions extends RequestInit {
  token?: string;
}

const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL || '/api').replace(
  /\/$/,
  '',
);

export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export const SESSION_EXPIRED_EVENT = 'estante:session-expired';

function getApiErrorMessage(payload: unknown, status: number): string {
  const data =
    typeof payload === 'object' && payload !== null
      ? (payload as Record<string, unknown>)
      : {};
  const directMessage =
    (typeof data.mensagem === 'string' && data.mensagem) ||
    (typeof data.message === 'string' && data.message);

  if (directMessage) return directMessage;

  const validationMessages = Array.isArray(data.errors)
    ? data.errors.flatMap((error) => {
        if (
          typeof error === 'object' &&
          error !== null &&
          'mensagem' in error &&
          typeof error.mensagem === 'string'
        ) {
          return [error.mensagem];
        }
        return [];
      })
    : [];

  return validationMessages.length > 0
    ? validationMessages.join('\n')
    : `A solicitação falhou (HTTP ${status}).`;
}

async function request<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const { token, ...init } = options;
  const headers = new Headers(init.headers);

  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(`${apiBaseUrl}${path}`, { ...init, headers });
  const responseText = await response.text();
  let payload: unknown = null;

  if (responseText) {
    try {
      payload = JSON.parse(responseText);
    } catch {
      if (response.ok) {
        throw new Error('A API retornou uma resposta que não é JSON válido.');
      }
    }
  }

  if (!response.ok) {
    const message = getApiErrorMessage(payload, response.status);

    if (response.status === 401 && token && typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent(SESSION_EXPIRED_EVENT, {
          detail: { token, message },
        }),
      );
    }

    throw new ApiError(message, response.status);
  }

  return payload as T;
}

export function login(email: string, senha: string) {
  return request<{ message: string; token: string }>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, senha }),
  });
}

export function register(nome: string, email: string, senha: string) {
  return request<{ message: string }>('/auth/register', {
    method: 'POST',
    body: JSON.stringify({ nome, email, senha }),
  });
}

export function createEmployee(
  token: string,
  employee: { nome: string; email: string; senha: string },
) {
  return request<CreatedEmployeeResponse>('/funcionarios', {
    method: 'POST',
    token,
    body: JSON.stringify(employee),
  });
}

export function updateEmployee(
  token: string,
  employeeId: string,
  employee: { nome: string; email: string; senha?: string },
) {
  return request<CreatedEmployeeResponse>(
    `/funcionarios/${encodeURIComponent(employeeId)}`,
    {
      method: 'PUT',
      token,
      body: JSON.stringify(employee),
    },
  );
}

export function deleteEmployee(token: string, employeeId: string) {
  return request<{ message: string }>(
    `/funcionarios/${encodeURIComponent(employeeId)}`,
    {
      method: 'DELETE',
      token,
    },
  );
}

export function listEmployees(
  token: string,
  filters: {
    page: number;
    limit: number;
    sortBy: 'nome' | 'email';
    order: 'asc' | 'desc';
  },
  signal?: AbortSignal,
) {
  const params = new URLSearchParams({
    page: String(filters.page),
    limit: String(filters.limit),
    sortBy: filters.sortBy,
    order: filters.order,
  });

  return request<EmployeesResponse>(`/funcionarios?${params.toString()}`, {
    token,
    signal,
  });
}

export function listCustomers(
  token: string,
  filters: { page: number; limit: number; search: string },
  signal?: AbortSignal,
) {
  const params = new URLSearchParams({
    page: String(filters.page),
    limit: String(filters.limit),
  });
  if (filters.search) params.set('busca', filters.search);

  return request<Customer[] | CustomersResponse>(`/clientes?${params.toString()}`, {
    token,
    signal,
  });
}

export function getCustomer(token: string, customerId: string, signal?: AbortSignal) {
  return request<Customer | { message?: string; cliente: Customer }>(
    `/clientes/${encodeURIComponent(customerId)}`,
    { token, signal },
  );
}

export function updateCustomer(
  token: string,
  customerId: string,
  customer: { nome: string; email: string },
) {
  return request<{ message: string; cliente: Customer }>(
    `/clientes/${encodeURIComponent(customerId)}`,
    {
      method: 'PATCH',
      token,
      body: JSON.stringify(customer),
    },
  );
}

export function setCustomerActive(
  token: string,
  customerId: string,
  ativo: boolean,
) {
  return request<{ message: string; cliente?: Customer }>(
    `/clientes/${encodeURIComponent(customerId)}/ativo`,
    {
      method: 'PATCH',
      token,
      body: JSON.stringify({ ativo }),
    },
  );
}

export function listBooks(
  token: string,
  filters: {
    search: string;
    category: string;
    sortBy: SortField;
    order: 'asc' | 'desc';
    page: number;
  },
  signal?: AbortSignal,
) {
  const params = new URLSearchParams({
    page: String(filters.page),
    limit: '12',
    sortBy: filters.sortBy,
    order: filters.order,
  });
  if (filters.search) params.set('busca', filters.search);
  if (filters.category) params.set('categoria', filters.category);

  return request<BooksResponse>(`/livros?${params.toString()}`, {
    token,
    signal,
  });
}

export function listInventory(token: string, signal?: AbortSignal) {
  return request<InventoryBook[]>('/estoque', { token, signal });
}

export function adjustInventory(
  token: string,
  bookId: string,
  quantity: number,
  action: 'entry' | 'removal',
) {
  return request<InventoryResponse>(`/estoque/${encodeURIComponent(bookId)}`, {
    method: action === 'entry' ? 'POST' : 'PATCH',
    token,
    body: JSON.stringify({ quantidade: quantity }),
  });
}

export function calculateCart(
  token: string,
  items: CartRequestItem[],
  signal?: AbortSignal,
) {
  return request<CartCalculation>('/carrinho/calcular', {
    method: 'POST',
    token,
    signal,
    body: JSON.stringify({ items }),
  });
}

export function createOrder(token: string, items: CartRequestItem[]) {
  return request<CreatedOrder>('/pedidos', {
    method: 'POST',
    token,
    body: JSON.stringify({ items }),
  });
}

export function listOrders(
  token: string,
  profile: UserProfile,
  filters: { status: OrderStatus | ''; page: number; limit: number },
  signal?: AbortSignal,
) {
  const params = new URLSearchParams({
    page: String(filters.page),
    limit: String(filters.limit),
  });
  if (filters.status) params.set('status', filters.status);

  const path = profile === 'cliente' ? '/pedidos/meus-pedidos' : '/pedidos';
  return request<OrdersResponse>(`${path}?${params.toString()}`, {
    token,
    signal,
  });
}

export function updateOrderStatus(
  token: string,
  orderId: string,
  status: OrderStatus,
) {
  return request<{ message: string; pedido: Order }>(
    `/pedidos/${orderId}/status`,
    {
      method: 'PATCH',
      token,
      body: JSON.stringify({ status }),
    },
  );
}
