import { Icono } from './Icon';

const PASOS = ['Buscar', 'Horario', 'Tus datos', 'Listo'] as const;

// actual: índice del paso en curso. 4 significa que la reserva ya está confirmada y todos los pasos están hechos.
export function Progreso({ actual }: { actual: 0 | 1 | 2 | 3 | 4 }) {
  return (
    <nav aria-label="Pasos de la reserva">
      <ol className="grid grid-cols-4 gap-2">
        {PASOS.map((nombre, i) => {
          const hecho = i < actual;
          const enCurso = i === actual;
          return (
            <li
              key={nombre}
              aria-current={enCurso ? 'step' : undefined}
              className="flex flex-col gap-2"
            >
              <span aria-hidden="true" className={`h-1 rounded-full ${hecho || enCurso ? 'bg-marca' : 'bg-linea-fuerte'}`} />
              <span className={`flex items-center gap-1 text-sm ${enCurso || hecho ? 'font-semibold text-texto' : 'text-texto-2'}`}>
                <span className="sr-only">Paso {i + 1} de {PASOS.length}, {hecho ? 'completado' : enCurso ? 'en curso' : 'pendiente'}: </span>
                {hecho ? <Icono nombre="ok" className="size-4" /> : null}
                {nombre}
              </span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
