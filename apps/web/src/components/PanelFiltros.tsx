'use client';

import { useId, useState, type ReactNode } from 'react';
import { Icono } from './Icon';

// Filtros avanzados (techada, superficie, servicios). En móvil se despliegan debajo de la barra; en escritorio quedan siempre visibles.
export function PanelFiltros({ activos, children }: { activos: number; children: ReactNode }) {
  const [abierto, setAbierto] = useState(false);
  const id = useId();
  return (
    <>
      <button
        type="button"
        aria-expanded={abierto}
        aria-controls={id}
        onClick={() => setAbierto((v) => !v)}
        className="ct-boton ct-boton--secundario ct-boton--ancho md:hidden"
      >
        <Icono nombre="filtros" className="size-5" />
        Más filtros{activos > 0 ? ` (${activos})` : ''}
      </button>
      <div id={id} className={`${abierto ? 'mt-4 block' : 'hidden'} md:mt-0 md:block`}>
        {children}
      </div>
    </>
  );
}
