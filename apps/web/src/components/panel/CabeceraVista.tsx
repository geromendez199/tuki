import type { ReactNode } from 'react';

// Cabecera de cada vista: título, contexto a la izquierda y acciones a la derecha.
export function CabeceraVista({ titulo, contexto, acciones }: { titulo: string; contexto?: ReactNode; acciones?: ReactNode }) {
  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex min-w-0 flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight text-texto sm:text-3xl">{titulo}</h1>
        {contexto ? <p className="text-base text-texto-2">{contexto}</p> : null}
      </div>
      {acciones ? <div className="flex flex-wrap items-center gap-3">{acciones}</div> : null}
    </header>
  );
}
