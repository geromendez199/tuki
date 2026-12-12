'use client';

import { useEffect, useId, useRef, type ReactNode } from 'react';
import { Icono } from '@/components/Icon';

type Props = { abierta: boolean; onCerrar: () => void; titulo: string; children: ReactNode };

/**
 * Diálogo modal: centrado en escritorio y hoja desde abajo en móvil.
 * Escape y el botón cierran, bloquea el scroll del fondo y devuelve el foco al disparador.
 */
export function Hoja({ abierta, onCerrar, titulo, children }: Props) {
  const panelRef = useRef<HTMLDivElement>(null);
  const idTitulo = useId();

  useEffect(() => {
    if (!abierta) return;
    const previo = document.activeElement as HTMLElement | null;
    const anteriorOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    panelRef.current?.focus();
    const teclado = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCerrar();
    };
    document.addEventListener('keydown', teclado);
    return () => {
      document.removeEventListener('keydown', teclado);
      document.body.style.overflow = anteriorOverflow;
      previo?.focus();
    };
  }, [abierta, onCerrar]);

  if (!abierta) return null;

  return (
    <div className="fixed inset-0 z-50">
      <button type="button" aria-label="Cerrar" tabIndex={-1} onClick={onCerrar} className="absolute inset-0 bg-texto/40" />
      <div className="pointer-events-none absolute inset-0 flex items-end justify-center sm:items-center sm:p-6">
        <div
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby={idTitulo}
          tabIndex={-1}
          className="hoja-entrada pointer-events-auto flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-[28px] border border-linea bg-superficie outline-none sm:max-w-lg sm:rounded-[28px]"
        >
          <div className="flex h-14 shrink-0 items-center justify-between border-b border-linea px-5">
            <h2 id={idTitulo} className="text-base font-semibold tracking-tight text-texto">{titulo}</h2>
            <button
              type="button"
              onClick={onCerrar}
              aria-label="Cerrar"
              className="inline-flex size-12 items-center justify-center rounded-full text-texto-2 transition-colors duration-150 hover:bg-superficie-hundida hover:text-texto"
            >
              <Icono nombre="cerrar" className="size-5" />
            </button>
          </div>
          <div className="overflow-y-auto overscroll-contain p-5">{children}</div>
        </div>
      </div>
    </div>
  );
}
