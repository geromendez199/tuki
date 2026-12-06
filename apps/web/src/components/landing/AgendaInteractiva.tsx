'use client';

import { useId, useState } from 'react';
import { LogoDeporte, type Deporte } from '@/components/Icon';

type Estado = 'libre' | 'ocupado' | 'propio';
type Vista = { id: string; nombre: string; cancha: string; horas: { hora: string; estado: Estado }[] };

const VISTAS: Vista[] = [
  {
    id: 'futbol5',
    nombre: 'Fútbol 5',
    cancha: 'Cancha 1',
    horas: [
      { hora: '18:00', estado: 'ocupado' },
      { hora: '19:00', estado: 'libre' },
      { hora: '20:00', estado: 'propio' },
      { hora: '21:00', estado: 'libre' },
      { hora: '22:00', estado: 'ocupado' },
      { hora: '23:00', estado: 'libre' },
    ],
  },
  {
    id: 'padel',
    nombre: 'Pádel',
    cancha: 'Cancha 2',
    horas: [
      { hora: '18:00', estado: 'libre' },
      { hora: '19:00', estado: 'ocupado' },
      { hora: '20:00', estado: 'libre' },
      { hora: '21:00', estado: 'ocupado' },
      { hora: '22:00', estado: 'libre' },
      { hora: '23:00', estado: 'libre' },
    ],
  },
  {
    id: 'tenis',
    nombre: 'Tenis',
    cancha: 'Cancha 1',
    horas: [
      { hora: '18:00', estado: 'ocupado' },
      { hora: '19:00', estado: 'ocupado' },
      { hora: '20:00', estado: 'libre' },
      { hora: '21:00', estado: 'libre' },
      { hora: '22:00', estado: 'libre' },
      { hora: '23:00', estado: 'ocupado' },
    ],
  },
];

const ETIQUETA: Record<Estado, string> = { libre: 'Libre', ocupado: 'Ocupado', propio: 'Reservado por vos' };

/**
 * Agenda de ejemplo. Los horarios libres se pueden tocar para ver cómo se reservan,
 * pero no se guarda nada: es una vista de demostración, y así se rotula.
 */
export function AgendaInteractiva() {
  const [vista, setVista] = useState(0);
  const [estados, setEstados] = useState<Record<string, Estado[]>>(() =>
    Object.fromEntries(VISTAS.map((v) => [v.id, v.horas.map((h) => h.estado)])),
  );
  const idBase = useId();
  const actual = VISTAS[vista]!;
  const celdas = estados[actual.id] ?? [];

  const alternar = (indice: number) => {
    setEstados((previo) => {
      const lista = [...(previo[actual.id] ?? [])];
      const estado = lista[indice];
      if (estado === 'libre') lista[indice] = 'propio';
      else if (estado === 'propio') lista[indice] = 'libre';
      return { ...previo, [actual.id]: lista };
    });
  };

  return (
    <div className="rounded-[28px] border border-linea bg-superficie p-6 text-left shadow-[0_8px_30px_rgb(0,0,0,0.04)] md:p-10">
      <div role="tablist" aria-label="Deporte" className="flex flex-wrap gap-2">
        {VISTAS.map((v, i) => (
          <button
            key={v.id}
            id={`${idBase}-tab-${v.id}`}
            type="button"
            role="tab"
            aria-selected={i === vista}
            aria-controls={`${idBase}-panel`}
            onClick={() => setVista(i)}
            className={`inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-semibold transition-colors duration-300 ${
              i === vista ? 'bg-marca text-sobre-marca' : 'border border-control-borde text-texto hover:bg-marca-suave'
            }`}
          >
            <LogoDeporte deporte={v.id as Deporte} className="size-5" />
            {v.nombre}
          </button>
        ))}
      </div>

      <div id={`${idBase}-panel`} role="tabpanel" aria-labelledby={`${idBase}-tab-${actual.id}`} className="mt-6">
        <div className="flex items-baseline justify-between gap-4 pb-6">
          <p className="text-lg font-semibold text-texto">{actual.nombre} · {actual.cancha}</p>
          <p className="shrink-0 text-sm text-texto-2">Vista de ejemplo</p>
        </div>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {actual.horas.map((h, i) => {
            const estado = celdas[i] ?? h.estado;
            const pulsable = estado !== 'ocupado';
            const clases =
              estado === 'propio'
                ? 'border-acento bg-acento text-sobre-acento'
                : estado === 'libre'
                  ? 'border-linea bg-fondo text-texto hover:border-marca'
                  : 'border-bloque bg-bloque text-sobre-bloque';
            const contenido = (
              <>
                <span className="text-lg font-bold tabular-nums">{h.hora}</span>
                <span className="text-sm">{ETIQUETA[estado]}</span>
              </>
            );
            return (
              <li key={h.hora}>
                {pulsable ? (
                  <button
                    type="button"
                    aria-pressed={estado === 'propio'}
                    aria-label={`${h.hora}, ${ETIQUETA[estado]}. Tocá para ${estado === 'propio' ? 'liberar' : 'elegir'} el horario de ejemplo`}
                    onClick={() => alternar(i)}
                    className={`flex min-h-20 w-full flex-col justify-center gap-1 rounded-2xl border px-4 py-3 text-left transition-colors duration-300 ${clases}`}
                  >
                    {contenido}
                  </button>
                ) : (
                  <div className={`flex min-h-20 flex-col justify-center gap-1 rounded-2xl border px-4 py-3 ${clases}`}>{contenido}</div>
                )}
              </li>
            );
          })}
        </ul>
        <p className="mt-6 text-sm text-texto-2">Tocá un horario libre para ver cómo se elige. Esta vista no reserva nada.</p>
      </div>
    </div>
  );
}
