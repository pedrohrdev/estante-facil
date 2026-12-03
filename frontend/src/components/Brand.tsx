import { BookOpen } from 'lucide-react';

export function Brand() {
  return (
    <a className="brand" href="#catalogo" aria-label="Estante Fácil — página inicial">
      <BookOpen size={22} strokeWidth={1.7} aria-hidden="true" />
      <span>Estante <strong>Fácil</strong></span>
    </a>
  );
}
