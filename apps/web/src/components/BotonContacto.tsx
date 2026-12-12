import { Icono } from '@/components/Icon';
import { ENLACE_WHATSAPP_TUKI } from '@/lib/contacto';

/** Contacto con Tuki por WhatsApp. "boton" para el pie y pantallas sueltas; "enlace" para menús; "icono" para cabeceras angostas. */
export function BotonContacto({ variante = 'boton', texto = 'Escribinos por WhatsApp' }: { variante?: 'boton' | 'enlace' | 'icono'; texto?: string }) {
  if (variante === 'icono') {
    return (
      <a href={ENLACE_WHATSAPP_TUKI} target="_blank" rel="noopener noreferrer" aria-label={`${texto} (se abre en WhatsApp)`} className="inline-flex size-12 shrink-0 items-center justify-center rounded-full text-texto-2 transition-colors duration-300 hover:bg-superficie-hundida hover:text-texto">
        <Icono nombre="whatsapp" className="size-5" />
      </a>
    );
  }
  const clase =
    variante === 'boton'
      ? 'inline-flex min-h-12 w-fit items-center gap-2 rounded-full border border-control-borde px-5 text-base font-semibold text-texto transition-colors duration-300 hover:bg-superficie-hundida'
      : 'inline-flex min-h-12 items-center gap-2 text-base text-texto-2 transition-colors duration-300 hover:text-texto';
  return (
    <a href={ENLACE_WHATSAPP_TUKI} target="_blank" rel="noopener noreferrer" className={clase}>
      <Icono nombre="whatsapp" className="size-5" />
      {texto}
      <span className="sr-only"> (se abre en WhatsApp)</span>
    </a>
  );
}
