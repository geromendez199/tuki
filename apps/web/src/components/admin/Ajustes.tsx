'use client';

import { useState } from 'react';
import { Auditoria } from './Auditoria';
import { CiudadesDeportes } from './CiudadesDeportes';
import { Moderacion } from './Moderacion';
import { PlanesComisiones } from './PlanesComisiones';
import { SECCION, TITULO_SECCION } from './comun';

export type AjusteId = 'ciudades' | 'moderacion' | 'planes' | 'auditoria';

const BLOQUES: { id: AjusteId; titulo: string; ayuda: string; Vista: () => React.JSX.Element }[] = [
  { id: 'ciudades', titulo: 'Ciudades y deportes', ayuda: 'Ciudades, canchas y categorías', Vista: CiudadesDeportes },
  { id: 'moderacion', titulo: 'Moderación y reportes', ayuda: 'Fotos, logos, reportes y ajustes', Vista: Moderacion },
  { id: 'planes', titulo: 'Planes y comisiones', ayuda: 'Precios de planes y comisión', Vista: PlanesComisiones },
  { id: 'auditoria', titulo: 'Registro de actividad', ayuda: 'Qué se hizo y cuándo', Vista: Auditoria },
];

/** Cada bloque se abre por separado y carga sus datos solo cuando se abre. */
export function Ajustes({ ajusteInicial }: { ajusteInicial: AjusteId | null }) {
  const [abierto, setAbierto] = useState<AjusteId | null>(ajusteInicial);

  return (
    <div className={SECCION}>
      <h2 className={TITULO_SECCION}>Ajustes</h2>
      {BLOQUES.map((b) => {
        const estaAbierto = abierto === b.id;
        const Vista = b.Vista;
        return (
          <details
            key={b.id}
            open={estaAbierto}
            onToggle={(e) => {
              const ahora = e.currentTarget.open;
              if (ahora) setAbierto(b.id);
              else if (abierto === b.id) setAbierto(null);
            }}
            className="rounded-sm border border-linea bg-superficie"
          >
            <summary className="flex min-h-14 cursor-pointer list-none flex-col justify-center gap-1 px-4 py-3 text-texto sm:flex-row sm:items-center sm:justify-between">
              <span className="text-base font-semibold">{b.titulo}</span>
              <span className="text-sm text-texto-2">{estaAbierto ? 'Tocá para cerrar' : b.ayuda}</span>
            </summary>
            {estaAbierto ? (
              <div className="border-t border-linea p-4">
                <Vista />
              </div>
            ) : null}
          </details>
        );
      })}
    </div>
  );
}
