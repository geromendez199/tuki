import type { ReactNode } from 'react';
import { Icono } from '@/components/Icon';

// Planilla de horarios del kit: Libre (borde sólido y precio), Ocupado (borde punteado, fondo hundido, palabra e ícono)
// y Elegido (relleno). Es una tabla ARIA: cada celda dice su estado en texto, no solo con color.

export type EstadoCelda = 'libre' | 'ocupada' | 'elegida';

const PREFIJO: Record<EstadoCelda, string> = { libre: 'Libre, ', ocupada: '', elegida: 'Elegido, ' };

/** Celda de solo lectura. Para una celda que se puede tocar, usar `className={clasesCelda(estado)}` en un botón. */
export function CeldaHorario({ estado, children }: { estado: EstadoCelda; children?: ReactNode }) {
  return (
    <span role="cell" className={clasesCelda(estado)}>
      {estado === 'ocupada' ? (
        <>
          <Icono nombre="cerrar" className="size-3.5" />
          Ocupado
        </>
      ) : (
        <>
          <span className="sr-only">{PREFIJO[estado]}</span>
          {children}
        </>
      )}
    </span>
  );
}

export const clasesCelda = (estado: EstadoCelda) => `ct-celda ct-celda--${estado}`;

export type FilaPlanilla = { nombre: string; celdas: Array<{ estado: EstadoCelda; texto?: string }> };

export function PlanillaHorarios({
  id,
  titulo,
  franjas,
  filas,
  ejemplo,
  sombra,
  recorte,
  pie,
  className,
}: {
  /** Id único del título (puede haber varias planillas en una pantalla). */
  id: string;
  titulo: string;
  franjas: string[];
  filas: FilaPlanilla[];
  /** Rotula la planilla como ilustrativa. */
  ejemplo?: boolean;
  sombra?: boolean;
  /** 6 franjas: en móvil muestra solo las 3 primeras. */
  recorte?: boolean;
  pie?: ReactNode;
  className?: string;
}) {
  const idTitulo = `ct-planilla-${id}`;
  return (
    <div className={['ct-planilla', sombra && 'ct-planilla--sombra', recorte && 'ct-planilla--recorte', className].filter(Boolean).join(' ')}>
      <div className="ct-planilla__cabeza">
        <p id={idTitulo} className="ct-planilla__titulo">{titulo}</p>
        {ejemplo ? <span className="ct-etiqueta-ejemplo">Ejemplo</span> : null}
      </div>
      <div role="table" aria-labelledby={idTitulo} className="ct-planilla__tabla">
        <div role="row" className="ct-planilla__fila">
          <span role="columnheader" className="ct-planilla__esquina">Cancha</span>
          {franjas.map((f) => <span key={f} role="columnheader" className="ct-planilla__hora">{f}</span>)}
        </div>
        {filas.map((f) => (
          <div key={f.nombre} role="row" className="ct-planilla__fila">
            <span role="rowheader" className="ct-planilla__cancha">{f.nombre}</span>
            {f.celdas.map((c, i) => <CeldaHorario key={i} estado={c.estado}>{c.texto}</CeldaHorario>)}
          </div>
        ))}
      </div>
      {pie}
    </div>
  );
}
