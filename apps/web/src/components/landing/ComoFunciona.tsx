const PASOS = [
  { titulo: 'Elegí ciudad y deporte', texto: 'Primero el país y la ciudad. Después fútbol 5, pádel o tenis.' },
  { titulo: 'Elegí cancha y horario', texto: 'Ves los horarios libres de cada local. El que elegís queda reservado 7 minutos.' },
  { titulo: 'Confirmá con el local', texto: 'Pagás por transferencia o en efectivo, según lo que indique cada local. Hoy no se cobra en línea.' },
] as const;

export function ComoFunciona() {
  return (
    <section id="como-funciona" aria-labelledby="como-funciona-titulo" className="border-t border-linea bg-superficie">
      <div className="mx-auto w-full max-w-(--tuki-ancho-escritorio) px-4 py-16 sm:px-6 md:py-24 lg:px-8">
        <div className="flex max-w-prose flex-col gap-3">
          <h2 id="como-funciona-titulo" className="text-2xl font-semibold tracking-tight text-texto md:text-3xl">Cómo funciona</h2>
          <p className="text-base leading-relaxed text-texto-2">Tres pasos. Sin cuenta si no la necesitás.</p>
        </div>
        <ol className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
          {PASOS.map((p, i) => (
            <li key={p.titulo} className="flex min-w-0 flex-col gap-4 rounded-sm border border-linea bg-fondo p-6 md:p-8">
              <span className="inline-flex size-10 items-center justify-center rounded-sm bg-marca text-base font-bold text-sobre-marca tabular-nums">{i + 1}</span>
              <h3 className="text-lg font-medium text-texto">{p.titulo}</h3>
              <p className="max-w-prose text-base leading-relaxed text-texto-2">{p.texto}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
