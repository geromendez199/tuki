import Link from 'next/link';
import { Revelar } from './Revelar';
import { SeccionEncabezado } from './SeccionEncabezado';

const PASOS = [
  { titulo: 'Elegí ciudad y deporte', texto: 'Primero el país y la ciudad. Después fútbol 5, pádel o tenis.' },
  { titulo: 'Elegí cancha y horario', texto: 'Cada horario libre queda reservado 7 minutos mientras confirmás.' },
  { titulo: 'Confirmá con el local', texto: 'Pagás por transferencia o en efectivo, según indique cada local.' },
] as const;

export function ComoFunciona() {
  return (
    <section id="como-funciona" aria-labelledby="como-funciona-titulo" className="border-t border-linea bg-superficie">
      <div className="mx-auto w-full max-w-(--tuki-ancho-escritorio) px-4 py-24 sm:px-6 md:py-36 lg:px-8">
        <SeccionEncabezado id="como-funciona-titulo" titulo="Tres pasos. Sin cuenta si no la necesitás.">
          <strong className="font-semibold text-texto">Hoy no se cobra en línea.</strong> Los precios los define cada local.
        </SeccionEncabezado>

        <ol className="mt-20 grid grid-cols-1 gap-16 text-center md:grid-cols-3 md:gap-10">
          {PASOS.map((p, i) => (
            <Revelar as="li" key={p.titulo} retraso={i * 120} className="flex flex-col items-center gap-4">
              <span aria-hidden="true" className="text-6xl leading-none font-bold tracking-[-0.03em] text-marca tabular-nums">{i + 1}</span>
              <h3 className="text-2xl font-semibold tracking-tight text-texto">{p.titulo}</h3>
              <p className="max-w-xs text-base leading-relaxed text-texto-2">{p.texto}</p>
            </Revelar>
          ))}
        </ol>

        <div className="mt-20 flex justify-center">
          <Link href="/explorar" className="group inline-flex min-h-12 items-center gap-1 text-base font-semibold text-marca">
            Ver turnos disponibles
            <span aria-hidden="true" className="transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-1">›</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
