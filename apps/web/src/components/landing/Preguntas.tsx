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
    <section id="preguntas" aria-labelledby="preguntas-titulo" className="mx-auto w-full max-w-(--tuki-ancho-escritorio) px-4 py-16 sm:px-6 md:py-24 lg:px-8">
      <div className="grid gap-10 lg:grid-cols-[1fr_2fr] lg:gap-16">
        <div className="flex max-w-prose flex-col gap-3">
          <h2 id="preguntas-titulo" className="text-2xl font-semibold tracking-tight text-texto md:text-3xl">Preguntas frecuentes</h2>
          <p className="text-base leading-relaxed text-texto-2">Lo que más preguntan antes de reservar.</p>
        </div>
        <div className="flex min-w-0 flex-col divide-y divide-linea border-y border-linea">
          {PREGUNTAS.map((q) => (
            <details key={q.p} className="group">
              <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 py-4 text-left text-base font-medium text-texto focus-visible:outline-none [&::-webkit-details-marker]:hidden">
                <span className="min-w-0">{q.p}</span>
                <Icono nombre="abajo" className="size-5 shrink-0 text-texto-2 transition-transform duration-200 group-open:rotate-180 motion-reduce:transition-none" />
              </summary>
              <p className="max-w-prose pb-5 text-base leading-relaxed text-texto-2">{q.r}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
