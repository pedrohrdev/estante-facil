import { useEffect, useRef } from 'react';
import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import type { Book, CartCalculation } from '../lib/api';
import { formatBookPrice, formatCents } from '../lib/format';

interface CartLine {
  book: Book;
  quantity: number;
}

interface CartDrawerProps {
  isOpen: boolean;
  items: CartLine[];
  calculation: CartCalculation | null;
  calculationError: string;
  calculating: boolean;
  onClose: () => void;
  onUpdateQuantity: (bookId: string, quantity: number) => void;
  onRemove: (bookId: string) => void;
  onCheckout: () => Promise<void>;
}

export function CartDrawer({
  isOpen,
  items,
  calculation,
  calculationError,
  calculating,
  onClose,
  onUpdateQuantity,
  onRemove,
  onCheckout,
}: CartDrawerProps) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    closeButtonRef.current?.focus();
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const calculatedById = new Map((calculation?.itens ?? []).map((line) => [line.livroId, line]));
  const canCheckout =
    items.length > 0 &&
    calculation?.valido === true &&
    !calculating &&
    !calculationError;

  return (
    <div
      className="drawer-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <aside className="cart-drawer" role="dialog" aria-modal="true" aria-labelledby="cart-title">
        <div className="drawer-header">
          <div>
            <p className="eyebrow">SUA PRÓXIMA LEITURA</p>
            <h2 id="cart-title">Sacola <span>({items.reduce((sum, item) => sum + item.quantity, 0)})</span></h2>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            className="icon-button"
            onClick={onClose}
            aria-label="Fechar sacola"
          >
            <X size={21} />
          </button>
        </div>

        <div className="drawer-content">
          {items.length === 0 ? (
            <div className="empty-cart">
              <ShoppingBag size={28} strokeWidth={1.5} />
              <h3>Sua sacola está vazia.</h3>
              <p>Quando encontrar uma história, ela fica por aqui.</p>
              <button type="button" className="text-button" onClick={onClose}>Voltar ao catálogo</button>
            </div>
          ) : (
            <ul className="cart-list">
              {items.map(({ book, quantity }) => {
                const calculationLine = calculatedById.get(book._id);
                const unavailable = calculationLine?.disponivel === false;
                const itemTitle = calculationLine?.titulo || book.titulo;

                return (
                  <li className="cart-line" key={book._id}>
                    <div className={`cart-cover cart-cover-${book.categoria.length % 5}`} aria-hidden="true">
                      <span>{itemTitle}</span>
                    </div>
                    <div className="cart-line-info">
                      <p className="book-publisher">{book.categoria}</p>
                      <h3>{itemTitle}</h3>
                      <p className="book-author">{book.autor}</p>
                      <p className="cart-unit-price">
                        {calculationLine?.precoUnitario !== undefined
                          ? formatCents(calculationLine.precoUnitario)
                          : calculating
                            ? 'Calculando preço…'
                            : formatBookPrice(book)}
                      </p>
                      {unavailable && (
                        <p className="availability-error">
                          {calculationLine?.problema === 'LIVRO_NAO_ENCONTRADO'
                            ? 'Este livro não está mais no catálogo.'
                            : 'Estoque insuficiente para essa quantidade.'}
                        </p>
                      )}
                      <div className="quantity-control" aria-label={`Quantidade de ${itemTitle}`}>
                        <button
                          type="button"
                          onClick={() => onUpdateQuantity(book._id, quantity - 1)}
                          aria-label={`Diminuir quantidade de ${itemTitle}`}
                        >
                          <Minus size={14} />
                        </button>
                        <span aria-live="polite">{quantity}</span>
                        <button
                          type="button"
                          onClick={() => onUpdateQuantity(book._id, quantity + 1)}
                          aria-label={`Aumentar quantidade de ${itemTitle}`}
                        >
                          <Plus size={14} />
                        </button>
                        <button
                          type="button"
                          className="remove-line"
                          onClick={() => onRemove(book._id)}
                          aria-label={`Remover ${itemTitle} da sacola`}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                    <span className="cart-line-total">
                      {calculationLine?.totalDoItem !== undefined
                        ? formatCents(calculationLine.totalDoItem)
                        : '—'}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {items.length > 0 && (
          <div className="drawer-footer">
            {calculationError && <p className="form-feedback form-error" role="alert">{calculationError}</p>}
            {calculating && <p className="calculation-note" role="status">Conferindo disponibilidade e valores…</p>}
            <div className="cart-total">
              <span>Total</span>
              <strong>{calculation ? formatCents(calculation.total) : '—'}</strong>
            </div>
            <p className="cart-disclaimer">O valor final é confirmado pelo catálogo antes do pedido.</p>
            <button
              type="button"
              className="primary-button checkout-button"
              disabled={!canCheckout}
              onClick={() => void onCheckout()}
            >
              Confirmar pedido
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
