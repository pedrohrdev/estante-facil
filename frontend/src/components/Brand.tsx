import { BookOpen } from 'lucide-react';
import type { MouseEventHandler } from 'react';

interface BrandProps {
  onClick?: MouseEventHandler<HTMLAnchorElement>;
}

export function Brand({ onClick }: BrandProps) {
  return (
    <a className="brand" href="#catalogo" onClick={onClick} aria-label="Estante Fácil — página inicial">
      <BookOpen size={22} strokeWidth={1.7} aria-hidden="true" />
      <span>Estante <strong>Fácil</strong></span>
    </a>
  );
}
