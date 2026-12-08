import { Icono } from '@/components/Icon';

/** Cinco estrellas con el puntaje entero relleno. Decorativas: el puntaje siempre va también escrito. */
export function Estrellas({ puntaje, className = 'size-5' }: { puntaje: number; className?: string }) {
  return (
    <span aria-hidden="true" className="inline-flex items-center gap-0.5 text-marca">
      {[1, 2, 3, 4, 5].map((n) => (
        <Icono key={n} nombre="estrella" className={`${className} ${n <= Math.round(puntaje) ? 'fill-current' : 'opacity-35'}`} />
      ))}
    </span>
  );
}
