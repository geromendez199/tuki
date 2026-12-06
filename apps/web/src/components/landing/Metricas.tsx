// Sólo datos reales de la base: deportes del catálogo, ciudades activas y locales publicados.
export function Metricas({ deportes, locales, ciudades }: { deportes: number; locales: number; ciudades: number }) {
  const items = [
    { valor: deportes, etiqueta: deportes === 1 ? 'deporte' : 'deportes' },
    { valor: ciudades, etiqueta: ciudades === 1 ? 'ciudad' : 'ciudades' },
    ...(locales > 0 ? [{ valor: locales, etiqueta: locales === 1 ? 'local publicado' : 'locales publicados' }] : []),
  ].filter((i) => i.valor > 0);
  return (
    <section aria-label="Datos de Tuki" className="border-y border-linea bg-superficie">
      <dl className="mx-auto grid w-full max-w-(--tuki-ancho-escritorio) grid-cols-1 gap-10 px-4 py-16 text-center sm:grid-cols-3 sm:px-6 md:py-20 lg:px-8">
        {items.map((i) => (
          <div key={i.etiqueta} className="flex flex-col-reverse gap-2">
            <dd className="text-5xl font-bold tracking-[-0.03em] tabular-nums text-texto md:text-6xl">{i.valor}</dd>
            <dt className="text-base text-texto-2">{i.etiqueta}</dt>
          </div>
        ))}
      </dl>
    </section>
  );
}
