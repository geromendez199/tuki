import Link from 'next/link';
import { AgendaInteractiva } from './AgendaInteractiva';
import { Revelar } from './Revelar';

export function Hero() {
  return (
    <section className="mx-auto flex w-full max-w-(--tuki-ancho-escritorio) flex-col items-center gap-20 px-4 pt-24 pb-24 text-center sm:px-6 md:gap-28 md:pt-36 md:pb-36 lg:px-8">
      <Revelar className="flex max-w-4xl flex-col items-center gap-8">
        <h1 className="text-[2.5rem] leading-[1.05] font-bold tracking-[-0.03em] text-balance text-texto sm:text-5xl md:text-7xl">
          Reservá tu cancha en menos de un minuto.
        </h1>
        <p className="max-w-2xl text-lg leading-relaxed text-texto-2 md:text-xl">
          Fútbol 5, pádel y tenis en Rafaela y Madrid. Elegís el horario, <strong className="font-semibold text-texto">lo reservás por 7 minutos</strong> y{' '}
          <strong className="font-semibold text-texto">confirmás con el local</strong>.
        </p>
        <div className="flex w-full flex-col items-center gap-4 sm:w-auto sm:flex-row sm:gap-8">
          <Link
            href="/explorar"
            className="inline-flex min-h-12 w-full items-center justify-center rounded-full bg-marca px-8 text-base font-semibold text-sobre-marca transition-[transform,background-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-marca/90 active:scale-[0.98] sm:w-auto"
          >
            Ver turnos disponibles
          </Link>
          <Link href="/panel" className="group inline-flex min-h-12 items-center gap-1 text-base font-semibold text-marca">
            Soy dueño de un local
            <span aria-hidden="true" className="transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-1">›</span>
          </Link>
        </div>
      </Revelar>

      <Revelar className="relative w-full max-w-3xl">
        <AgendaInteractiva />
        <p aria-hidden="true" className="absolute right-4 -bottom-5 rounded-full border border-linea bg-fondo/70 px-4 py-2 text-sm font-medium text-texto backdrop-blur-xl md:right-8">
          Cada horario se bloquea mientras lo reservás
        </p>
      </Revelar>
    </section>
  );
}
