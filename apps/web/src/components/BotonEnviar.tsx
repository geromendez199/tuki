'use client';

import type { ReactNode } from 'react';
import { useFormStatus } from 'react-dom';

// Botón de envío con estado de carga real: lee el estado del formulario que lo contiene.
export function BotonEnviar({
  children,
  pendiente,
  variante = 'principal',
}: {
  children: ReactNode;
  pendiente: string;
  variante?: 'principal' | 'peligro';
}) {
  const { pending } = useFormStatus();
  const estilo =
    variante === 'peligro'
      ? 'border border-error bg-superficie text-error hover:bg-error-suave active:bg-error-suave'
      : 'bg-marca text-sobre-marca hover:bg-marca/90 active:bg-marca/80';
  return (
    <button
      type="submit"
      disabled={pending}
      aria-busy={pending || undefined}
      className={`inline-flex min-h-12 w-fit items-center justify-center gap-2 rounded-sm px-6 text-base font-semibold disabled:cursor-progress disabled:opacity-70 ${estilo}`}
    >
      {pending ? pendiente : children}
    </button>
  );
}
