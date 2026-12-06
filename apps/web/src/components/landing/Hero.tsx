import Link from 'next/link';

const AGENDA = [
  { hora: '18:00', estado: 'Ocupado' },
  { hora: '19:00', estado: 'Libre' },
  { hora: '20:00', estado: 'Reservado por vos' },
  { hora: '21:00', estado: 'Libre' },
  { hora: '22:00', estado: 'Ocupado' },
  { hora: '23:00', estado: 'Libre' },
] as const;

export function Hero() {
  return (
    <section className="mx-auto grid w-full max-w-(--tuki-ancho-escritorio) items-center gap-12 px-4 py-16 sm:px-6 md:py-24 lg:grid-cols-2 lg:gap-16 lg:px-8">
      <div className="flex min-w-0 flex-col gap-6">
        <h1 className="text-4xl leading-[1.1] font-bold tracking-tight text-texto md:text-6xl">Reservá tu cancha en menos de un minuto.</h1>
        <p className="max-w-prose text-base leading-relaxed text-texto-2">
          Fútbol 5, pádel y tenis en Rafaela y Madrid. Elegís el horario, lo reservás por 7 minutos y confirmás con el local.
        </p>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Link
            href="/explorar"
            className="inline-flex min-h-12 items-center justify-center rounded-sm bg-marca px-6 text-base font-semibold text-sobre-marca transition-transform hover:bg-marca/90 active:scale-[0.98] focus-visible:outline-none"
          >
            Ver turnos disponibles
          </Link>
          <Link
            href="/local"
            className="inline-flex min-h-12 items-center justify-center rounded-sm border border-control-borde px-6 text-base font-semibold text-texto transition-transform hover:bg-marca-suave active:scale-[0.98] focus-visible:outline-none"
          >
            Soy dueño de un local
          </Link>
        </div>
      </div>

      <div aria-hidden="true" className="min-w-0 rounded-sm border border-linea bg-superficie p-6 shadow-sm md:p-8">
        <div className="flex items-baseline justify-between gap-4 border-b border-linea pb-4">
          <p className="truncate text-base font-semibold text-texto">Ejemplo de agenda</p>
          <p className="shrink-0 text-sm text-texto-2">Fútbol 5 · Cancha 1</p>
        </div>
        <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {AGENDA.map((t) => {
            const libre = t.estado === 'Libre';
            const propio = t.estado === 'Reservado por vos';
            return (
              <li
                key={t.hora}
                className={`flex min-h-16 flex-col justify-center gap-1 rounded-sm border px-3 py-2 ${
                  propio ? 'border-marca bg-marca text-sobre-marca' : libre ? 'border-linea text-texto' : 'border-linea bg-bloque text-sobre-bloque'
                }`}
              >
                <span className="text-base font-bold tabular-nums">{t.hora}</span>
                <span className="truncate text-xs">{t.estado}</span>
              </li>
            );
          })}
        </ul>
        <p className="mt-6 text-sm text-texto-2">Cada horario se bloquea mientras lo reservás.</p>
      </div>
    </section>
  );
}
