import { Icono } from '@/components/Icon';

const PREGUNTAS = [
  {
    p: '¿Tengo que crear una cuenta para reservar?',
    r: 'No. Podés reservar con tu nombre y tu WhatsApp. La cuenta con DNI sirve para ver tus turnos, compartirlos y sumarte a búsquedas o torneos.',
  },
  {
    p: '¿Cuánto tiempo tengo para confirmar?',
    r: 'Al elegir un horario queda reservado 7 minutos. Si no confirmás en ese plazo, se libera para otra persona.',
  },
  {
    p: '¿Puedo pagar en línea?',
    r: 'Hoy no. Pagás por transferencia o en efectivo en el local, según lo que indique cada uno.',
  },
  {
    p: '¿Cómo cancelo un turno?',
    r: 'Desde el enlace de tu reserva, dentro del plazo que fija cada local.',
  },
  {
    p: '¿Dónde funciona Tuki?',
    r: 'Por ahora en Rafaela (Santa Fe, Argentina) y Madrid (España). Cada ciudad tiene su moneda y su horario.',
  },
] as const;

export function Preguntas() {
  return (
    <section id="preguntas" aria-labelledby="preguntas-titulo" className="mx-auto w-full max-w-(--tuki-ancho-escritorio) px-4 py-24 sm:px-6 md:py-36 lg:px-8">
      <h2 id="preguntas-titulo" className="text-center text-4xl leading-[1.05] font-bold tracking-[-0.03em] text-balance text-texto md:text-6xl">
        Preguntas frecuentes
      </h2>
      <div className="mx-auto mt-16 flex max-w-3xl flex-col border-t border-linea">
        {PREGUNTAS.map((q) => (
          <details key={q.p} className="group border-b border-linea">
            <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-6 py-6 text-lg font-medium text-texto [&::-webkit-details-marker]:hidden">
              <span className="min-w-0">{q.p}</span>
              <Icono
                nombre="abajo"
                className="size-5 shrink-0 text-texto-2 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-open:rotate-180 motion-reduce:transition-none"
              />
            </summary>
            <p className="max-w-prose pb-6 text-base leading-relaxed text-texto-2">{q.r}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
