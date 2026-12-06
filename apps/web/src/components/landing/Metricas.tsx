// Sólo datos reales: deportes del catálogo, ciudades activas y locales publicados (conteo de la base).
export function Metricas({ locales, ciudades }: { locales: number; ciudades: number }) {
  const items = [
    { valor: '3', etiqueta: 'deportes: fútbol 5, pádel y tenis' },
    { valor: String(ciudades), etiqueta: ciudades === 1 ? 'ciudad disponible' : 'ciudades disponibles' },
    ...(locales > 0 ? [{ valor: String(locales), etiqueta: locales === 1 ? 'local publicado' : 'locales publicados' }] : []),
  ];
  return (
    <section aria-label="Datos de Tuki" className="border-y border-linea bg-superficie">
      <dl className={`mx-auto grid w-full max-w-(--tuki-ancho-escritorio) gap-6 px-4 py-8 sm:px-6 lg:px-8 ${items.length === 3 ? 'grid-cols-1 sm:grid-cols-3' : 'grid-cols-1 sm:grid-cols-2'}`}>
        {items.map((i) => (
          <div key={i.etiqueta} className="flex min-w-0 items-baseline gap-3">
            <dt className="sr-only">{i.etiqueta}</dt>
            <dd className="text-3xl font-bold tabular-nums text-texto">{i.valor}</dd>
            <dd className="min-w-0 text-base text-texto-2">{i.etiqueta}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
