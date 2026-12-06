'use client';

import { useState } from 'react';

const CHIP = 'inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-medium transition-colors duration-300';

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

const BUSQUEDAS = {
  equipo: 'Busca 2 jugadores · Martes 21:00',
  rival: 'Busca rival · Nivel medio · Jueves 20:00',
} as const;

/** Alterna entre buscar equipo o rival, con el texto de ejemplo de cada caso. */
export function BuscarEjemplo() {
  const [tipo, setTipo] = useState<keyof typeof BUSQUEDAS>('equipo');
  return (
    <div className="flex flex-col gap-3">
      <div role="group" aria-label="Tipo de búsqueda" className="flex flex-wrap gap-2">
        {(Object.keys(BUSQUEDAS) as (keyof typeof BUSQUEDAS)[]).map((t) => (
          <button
            key={t}
            type="button"
            aria-pressed={tipo === t}
            onClick={() => setTipo(t)}
            className={`${CHIP} ${tipo === t ? 'border-marca bg-marca text-sobre-marca' : 'border-control-borde text-texto hover:bg-marca-suave'}`}
          >
            {t === 'equipo' ? 'Buscar equipo' : 'Buscar rival'}
          </button>
        ))}
      </div>
      <p aria-live="polite" className="text-sm text-texto-2">{BUSQUEDAS[tipo]}</p>
    </div>
  );
}

const CUPOS_TOTAL = 8;

/** Inscripción de ejemplo: cada toque suma un equipo hasta llenar el torneo. */
export function CuposEjemplo({ inicial = 6 }: { inicial?: number }) {
  const [ocupados, setOcupados] = useState(inicial);
  const lleno = ocupados >= CUPOS_TOTAL;
  const porcentaje = Math.round((ocupados / CUPOS_TOTAL) * 100);
  return (
    <div className="flex flex-col gap-4">
      <div role="progressbar" aria-label="Cupos del torneo de ejemplo" aria-valuemin={0} aria-valuemax={CUPOS_TOTAL} aria-valuenow={ocupados} aria-valuetext={`${ocupados} de ${CUPOS_TOTAL} cupos ocupados`} className="h-2 w-full overflow-hidden rounded-full bg-superficie-hundida">
        <div className="h-full rounded-full bg-marca transition-[width] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]" style={{ width: `${porcentaje}%` }} />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-texto-2">Ejemplo: {ocupados} de {CUPOS_TOTAL} cupos ocupados</p>
        <button
          type="button"
          disabled={lleno}
          onClick={() => setOcupados((n) => Math.min(CUPOS_TOTAL, n + 1))}
          className="inline-flex min-h-11 items-center rounded-full border border-control-borde px-4 text-sm font-semibold text-texto transition-colors duration-300 hover:bg-marca-suave disabled:cursor-not-allowed disabled:text-texto-2 disabled:hover:bg-transparent"
        >
          {lleno ? 'Torneo completo' : 'Anotar un equipo'}
        </button>
      </div>
    </div>
  );
}
