'use client';

import type { ReactNode } from 'react';
import { useFormStatus } from 'react-dom';
import { clasesBoton } from './cartel/Boton';

// Botón de envío con estado de carga real: lee el estado del formulario que lo contiene.
// Estilo del kit del cartel; `sombra` solo en niveles A y B (en el panel va sin sombra).
export function BotonEnviar({
  children,
  pendiente,
  variante = 'principal',
  sombra,
  ancho,
}: {
  children: ReactNode;
  pendiente: string;
  variante?: 'principal' | 'peligro';
  sombra?: boolean;
  ancho?: boolean;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      aria-busy={pending || undefined}
      className={clasesBoton({ variante: variante === 'peligro' ? 'peligro' : 'primario', sombra, ancho, className: ancho ? undefined : 'w-fit' })}
    >
      {pending ? pendiente : children}
    </button>
  );
}
