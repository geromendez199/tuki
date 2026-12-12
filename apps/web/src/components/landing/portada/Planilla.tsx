import { PlanillaHorarios, type EstadoCelda, type FilaPlanilla } from '@/components/cartel/Planilla';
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
  const filas: FilaPlanilla[] = d.canchas.map((c, fi) => ({
    nombre: c.nombre,
    celdas: c.estados.map((e, ci) => {
      const estado: EstadoCelda = elegida && elegida[0] === fi && elegida[1] === ci ? 'elegida' : e === 'L' ? 'libre' : 'ocupada';
      return { estado, texto: estado === 'ocupada' ? undefined : importe(d.precio[ci], 'ARS') };
    }),
  }));
  return (
    <PlanillaHorarios
      id={`lp-${id}`}
      titulo={d.titulo}
      franjas={FRANJAS}
      filas={filas}
      ejemplo
      sombra
      recorte
      className={`lp-planilla ${className ?? ''}`}
      pie={
        cuenta ? (
          <p className="ct-planilla__cuenta">
            <span>Turno bloqueado</span>
            <span className="ct-cuenta" aria-label="Quedan 6 minutos 59 segundos (ejemplo)">06:59</span>
          </p>
        ) : null
      }
    />
  );
}
