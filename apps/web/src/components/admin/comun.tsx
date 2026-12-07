'use client';

import type { ReactNode } from 'react';
import { BOTON_SECUNDARIO } from '@/components/panel/datos';

export const BOTON_ACCION =
  'inline-flex min-h-12 items-center justify-center rounded-full border border-control-borde px-5 text-base font-medium text-texto transition-colors duration-300 hover:bg-marca-suave disabled:cursor-not-allowed disabled:opacity-60';

export const SECCION = 'flex flex-col gap-4';
export const TITULO_SECCION = 'text-xl font-semibold text-texto';

export function Cargando({ texto = 'Cargando…' }: { texto?: string }) {
  return <p role="status" className="text-base text-texto-2">{texto}</p>;
}

export function ErrorCarga({ mensaje, onReintentar }: { mensaje: string; onReintentar: () => void }) {
  return (
    <div className="flex flex-col items-start gap-3">
      <p role="alert" className="text-base text-error">{mensaje}</p>
      <button type="button" onClick={onReintentar} className={BOTON_SECUNDARIO}>Reintentar</button>
    </div>
  );
}

export function Vacio({ children }: { children: ReactNode }) {
  return <p className="text-base text-texto-2">{children}</p>;
}

/** Resultado de una acción. El texto siempre se lee (no se comunica solo con color). */
export function Aviso({ tipo, children }: { tipo: 'ok' | 'error'; children: ReactNode }) {
  return (
    <p role={tipo === 'error' ? 'alert' : 'status'} className={`text-base ${tipo === 'error' ? 'text-error' : 'text-ok'}`}>
      {children}
    </p>
  );
}

export const fechaCorta = (iso: string) =>
  new Date(iso).toLocaleString('es-AR', { dateStyle: 'short', timeStyle: 'short' });
