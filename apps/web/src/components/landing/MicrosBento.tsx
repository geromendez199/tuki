'use client';

import { useState } from 'react';

const CHIP = 'inline-flex min-h-12 items-center rounded-full border px-4 text-sm font-medium transition-colors duration-300';

const HORARIOS = [
  { hora: '18:00', libre: true },
  { hora: '19:00', libre: false },
  { hora: '20:00', libre: true },
  { hora: '21:00', libre: true },
];

/** Horarios de ejemplo: al tocar uno libre queda marcado como elegido. No reserva nada. */
export function HorariosEjemplo() {
  const [elegido, setElegido] = useState<string | null>(null);
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        {HORARIOS.map((h) => {
          const activo = elegido === h.hora;
          if (!h.libre) {
            return (
              <span key={h.hora} className={`${CHIP} border-bloque bg-bloque text-sobre-bloque`}>
                {h.hora} · Ocupado
              </span>
            );
          }
          return (
            <button
              key={h.hora}
              type="button"
              aria-pressed={activo}
              onClick={() => setElegido(activo ? null : h.hora)}
              className={`${CHIP} ${activo ? 'border-acento bg-acento text-sobre-acento' : 'border-linea text-texto hover:border-marca'}`}
            >
              {h.hora} · {activo ? 'Elegido' : 'Libre'}
            </button>
          );
        })}
      </div>
      <p className="text-sm text-texto-2">Ejemplo: tocá un horario libre.</p>
    </div>
  );
}

