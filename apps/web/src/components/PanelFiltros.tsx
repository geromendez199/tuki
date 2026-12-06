'use client';

import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Icono } from './Icon';

// Escritorio: el panel es una columna fija a la izquierda.
// Móvil: el panel es una hoja inferior que se abre desde un botón fijo. Escape y el botón cierran y devuelven el foco.
export function PanelFiltros({ activos, resultados, children }: { activos: number; resultados: number; children: ReactNode }) {
  const [abierto, setAbierto] = useState(false);
  const botonRef = useRef<HTMLButtonElement>(null);
  const hojaRef = useRef<HTMLDivElement>(null);
  const titulo = useId();

  const cerrar = useCallback(() => {
    setAbierto(false);
    requestAnimationFrame(() => botonRef.current?.focus());
  }, []);

  useEffect(() => {
    if (!abierto) return;
    const alTeclear = (e: KeyboardEvent) => {
      if (e.key === 'Escape') cerrar();
    };
    document.addEventListener('keydown', alTeclear);
    const scrollPrevio = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    hojaRef.current?.querySelector<HTMLButtonElement>('button')?.focus();
    return () => {
      document.removeEventListener('keydown', alTeclear);
      document.body.style.overflow = scrollPrevio;
    };
  }, [abierto, cerrar]);

  return (
    <>
      <button
        ref={botonRef}
        type="button"
        aria-expanded={abierto}
        aria-controls={titulo}
        onClick={() => setAbierto(true)}
        className={
          abierto
            ? 'hidden'
            : 'fixed inset-x-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-40 flex min-h-12 items-center justify-center gap-2 rounded-sm bg-marca px-6 text-base font-semibold text-sobre-marca md:hidden'
        }
      >
        <Icono nombre="filtros" className="size-5" />
        Filtros{activos > 0 ? ` (${activos})` : ''}
      </button>

      {abierto ? (
        <div aria-hidden="true" onClick={cerrar} className="fixed inset-0 z-40 bg-[var(--tuki-velo)] md:hidden" />
      ) : null}

      <div
        ref={hojaRef}
        id={titulo}
        role={abierto ? 'dialog' : undefined}
        aria-modal={abierto ? true : undefined}
        aria-labelledby={abierto ? `${titulo}-t` : undefined}
        className={
          abierto
            ? 'fixed inset-x-0 bottom-0 z-50 max-h-[85dvh] overflow-y-auto rounded-t-lg border-t border-linea-fuerte bg-fondo px-4 pt-4 pb-6 md:static md:block md:max-h-none md:overflow-visible md:rounded-none md:border-0 md:bg-transparent md:p-0'
            : 'hidden md:block'
        }
      >
        <div className="mb-4 flex items-center justify-between md:hidden">
          <h2 id={`${titulo}-t`} className="text-2xl font-bold text-texto">Filtros</h2>
          <button
            type="button"
            onClick={cerrar}
            aria-label="Cerrar filtros"
            className="inline-flex size-12 items-center justify-center rounded-sm text-texto"
          >
            <Icono nombre="cerrar" />
          </button>
        </div>
        {children}
        <div className="sticky bottom-0 -mx-4 mt-4 border-t border-linea bg-fondo p-4 md:hidden">
          <button type="button" onClick={cerrar} className="inline-flex min-h-12 w-full items-center justify-center rounded-sm bg-marca text-base font-semibold text-sobre-marca hover:bg-marca/90 active:bg-marca/80">
            Ver {resultados} {resultados === 1 ? 'local' : 'locales'}
          </button>
        </div>
      </div>
    </>
  );
}
