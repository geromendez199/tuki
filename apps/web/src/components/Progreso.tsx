import { Icono } from './Icon';

// Tres pasos visibles del flujo de reserva. "Horario" se elige en la ficha del local; "Datos" y "Confirmar" comparten
// pantalla (el mismo envío bloquea y confirma el turno). actual: índice del paso en curso; 3 = reserva hecha.
const PASOS = ['Horario', 'Datos', 'Confirmar'] as const;

export function Progreso({ actual, className }: { actual: 0 | 1 | 2 | 3; className?: string }) {
  return (
    <nav aria-label="Pasos de la reserva" className={className}>
      <ol className="ct-pasos">
        {PASOS.map((nombre, i) => {
          const hecho = i < actual;
          const enCurso = i === actual;
          return (
            <li key={nombre} aria-current={enCurso ? 'step' : undefined} className={`ct-paso ${hecho ? 'ct-paso--hecho' : enCurso ? 'ct-paso--actual' : ''}`}>
              <span className="ct-paso__numero" aria-hidden="true">
                {hecho ? <Icono nombre="ok" className="size-4" /> : i + 1}
              </span>
              <span className="ct-paso__nombre">
                <span className="sr-only">Paso {i + 1} de {PASOS.length}, {hecho ? 'completado' : enCurso ? 'en curso' : 'pendiente'}: </span>
                {nombre}
              </span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
