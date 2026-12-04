import { ShoppingBag } from 'lucide-react';
import type { Book } from '../lib/api';
import { formatBookPrice } from '../lib/format';

interface BookCardProps {
  book: Book;
  index: number;
  onAdd: (book: Book) => void;
  canAddToCart?: boolean;
}

export function BookCard({ book, index, onAdd, canAddToCart = true }: BookCardProps) {
  return (
    <article className="book-card">
      <div className={`book-stage book-stage-${index % 5}`}>
        <div className="cover-art" aria-hidden="true">
          <span className="cover-category">{book.categoria}</span>
          <strong>{book.titulo}</strong>
          <span className="cover-author">{book.autor}</span>
          <span className="cover-symbol">✳</span>
        </div>
      </div>
      <div className="book-details">
        <p className="book-publisher">{book.editora || book.categoria}</p>
        <h2>{book.titulo}</h2>
        <p className="book-author">{book.autor}</p>
        <div className="book-purchase-row">
          <div>
            <p className="book-price">{formatBookPrice(book)}</p>
            <p className={`stock-label ${book.estoque > 0 ? '' : 'stock-empty'}`}>
              {book.estoque > 0
                ? `${book.estoque} ${book.estoque === 1 ? 'unidade' : 'unidades'}`
                : 'Sem estoque'}
            </p>
          </div>
          {canAddToCart && (
            <button
              type="button"
              className="add-book-button"
              onClick={() => onAdd(book)}
              disabled={book.estoque < 1}
              aria-label={`Adicionar ${book.titulo} à sacola`}
              title={book.estoque > 0 ? 'Adicionar à sacola' : 'Livro esgotado'}
            >
              <ShoppingBag size={17} strokeWidth={1.8} />
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
