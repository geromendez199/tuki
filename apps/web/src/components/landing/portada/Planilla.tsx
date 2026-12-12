import { Icono } from '@/components/Icon';
import { importe } from '@/lib/publico';

// Planilla del día, rotulada "Ejemplo": locales, canchas y precios ficticios. Usa el vocabulario de la app:
// Libre (borde sólido y precio), Ocupado (borde punteado, fondo hundido, palabra e ícono) y Elegido (relleno marino).

const FRANJAS = ['18:00', '19:00', '20:00', '21:00', '22:00', '23:00'];

type Celda = 'L' | 'O';
const DATOS = {
  padel: {
    titulo: 'Pádel · sábado',
    precio: [2400000, 2400000, 2800000, 2800000, 2800000, 2400000],
    canchas: [
      { nombre: 'Cancha 1', estados: ['L', 'O', 'O', 'L', 'O', 'L'] as Celda[] },
      { nombre: 'Cancha 2', estados: ['O', 'L', 'O', 'L', 'L', 'O'] as Celda[] },
      { nombre: 'Cancha 3', estados: ['L', 'L', 'O', 'O', 'L', 'L'] as Celda[] },
      { nombre: 'Cancha 4', estados: ['O', 'O', 'L', 'O', 'O', 'L'] as Celda[] },
    ],
  },
  futbol: {
    titulo: 'Fútbol 5 · sábado',
    precio: [4000000, 4000000, 4600000, 4600000, 4600000, 4000000],
    canchas: [
      { nombre: 'Cancha A', estados: ['O', 'L', 'O', 'O', 'L', 'L'] as Celda[] },
      { nombre: 'Cancha B', estados: ['L', 'O', 'L', 'O', 'O', 'L'] as Celda[] },
      { nombre: 'Cancha C', estados: ['L', 'L', 'O', 'L', 'O', 'O'] as Celda[] },
      { nombre: 'Cancha D', estados: ['O', 'L', 'L', 'O', 'L', 'O'] as Celda[] },
    ],
  },
} as const;

export function Planilla({
  deporte,
  elegida,
  cuenta,
  className,
  id,
}: {
  /** Id único del título (puede haber varias planillas en la página). */
  id: string;
  deporte: keyof typeof DATOS;
  /** [fila, columna] del horario elegido, relleno marino. */
  elegida?: [number, number];
  /** Muestra la cuenta regresiva del bloqueo de 7 minutos (valor de ejemplo). */
  cuenta?: boolean;
  className?: string;
}) {
  const d = DATOS[deporte];
  const idTitulo = `lp-planilla-${id}`;
  return (
    <div className={`lp-planilla ${className ?? ''}`}>
      <div className="lp-planilla__cabeza">
        <p id={idTitulo} className="lp-planilla__titulo">{d.titulo}</p>
        <span className="lp-etiqueta-ejemplo">Ejemplo</span>
      </div>
      <div role="table" aria-labelledby={idTitulo} className="lp-planilla__tabla">
        <div role="row" className="lp-planilla__fila">
          <span role="columnheader" className="lp-planilla__esquina">Cancha</span>
          {FRANJAS.map((f) => <span key={f} role="columnheader" className="lp-planilla__hora">{f}</span>)}
        </div>
        {d.canchas.map((c, fi) => (
          <div key={c.nombre} role="row" className="lp-planilla__fila">
            <span role="rowheader" className="lp-planilla__cancha">{c.nombre}</span>
            {c.estados.map((e, ci) => {
              const esElegida = elegida && elegida[0] === fi && elegida[1] === ci;
              if (esElegida) {
                return (
                  <span key={ci} role="cell" className="lp-celda lp-celda--elegida">
                    <span className="sr-only">Elegido, </span>{importe(d.precio[ci], 'ARS')}
                  </span>
                );
              }
              return e === 'L' ? (
                <span key={ci} role="cell" className="lp-celda lp-celda--libre">
                  <span className="sr-only">Libre, </span>{importe(d.precio[ci], 'ARS')}
                </span>
              ) : (
                <span key={ci} role="cell" className="lp-celda lp-celda--ocupada">
                  <Icono nombre="cerrar" className="size-3.5" />Ocupado
                </span>
              );
            })}
          </div>
        ))}
      </div>
      {cuenta ? (
        <p className="lp-planilla__cuenta">
          <span>Turno bloqueado</span>
          <span className="lp-cuenta" aria-label="Quedan 6 minutos 59 segundos (ejemplo)">06:59</span>
        </p>
      ) : null}
    </div>
  );
}
