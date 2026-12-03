import type { Book, DecimalValue } from './api';

export function decimalToNumber(value: DecimalValue): number {
  const normalized = typeof value === 'object' ? value.$numberDecimal : value;
  return Number(normalized);
}

export function formatPrice(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
}

export function formatBookPrice(book: Book): string {
  const price = decimalToNumber(book.preco);
  return Number.isFinite(price) ? formatPrice(price) : 'Preço indisponível';
}

export function formatCents(value: number | undefined): string {
  if (typeof value !== 'number' || !Number.isFinite(value)) return '—';
  return formatPrice(value / 100);
}
