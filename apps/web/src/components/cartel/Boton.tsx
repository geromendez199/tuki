import Link from 'next/link';
import type { ComponentPropsWithoutRef, ReactNode } from 'react';

// Botón del kit. Estados: default, hover, pressed (active), focus (anillo global), disabled, loading (aria-busy con texto)
// y error/éxito, que se comunican con el mensaje del formulario (role="status"/"alert"), no con el botón.
// `sombra` solo en niveles A y B; en el panel y la administración (nivel C) va sin sombra.

export type VarianteBoton = 'primario' | 'secundario' | 'peligro' | 'acento' | 'inverso';

type Comunes = {
  variante?: VarianteBoton;
  sombra?: boolean;
  chico?: boolean;
  ancho?: boolean;
  /** Muestra `textoCargando` y marca aria-busy; el botón queda deshabilitado. */
  cargando?: boolean;
  textoCargando?: string;
  className?: string;
  children: ReactNode;
};

export function clasesBoton({ variante = 'primario', sombra, chico, ancho, className }: Omit<Comunes, 'children'>) {
  return ['ct-boton', `ct-boton--${variante}`, sombra && 'ct-boton--sombra', chico && 'ct-boton--chico', ancho && 'ct-boton--ancho', className]
    .filter(Boolean)
    .join(' ');
}

export function Boton({ variante, sombra, chico, ancho, cargando, textoCargando, className, children, disabled, type = 'button', ...resto }: Comunes & Omit<ComponentPropsWithoutRef<'button'>, 'children' | 'className'>) {
  return (
    <button
      {...resto}
      type={type}
      disabled={disabled || cargando}
      aria-busy={cargando || undefined}
      className={clasesBoton({ variante, sombra, chico, ancho, className })}
    >
      {cargando && textoCargando ? textoCargando : children}
    </button>
  );
}

/** Enlace con forma de botón (navegación, no acción). */
export function BotonEnlace({ variante, sombra, chico, ancho, className, children, href, ...resto }: Omit<Comunes, 'cargando' | 'textoCargando'> & { href: string } & Omit<ComponentPropsWithoutRef<'a'>, 'children' | 'className' | 'href'>) {
  const clases = clasesBoton({ variante, sombra, chico, ancho, className });
  if (href.startsWith('#') || /^https?:/.test(href)) {
    return <a {...resto} href={href} className={clases}>{children}</a>;
  }
  return <Link {...resto} href={href} className={clases}>{children}</Link>;
}
