import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { AMENITIES, SUPERFICIES, extrasDelLocal, fechaLocal, horaLocal, obtenerLocal, pesos, slotsDelRecurso } from '@/lib/publico';

type Params = { slug: string };
type Busqueda = Record<string, string | string[] | undefined>;
const uno = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
const fechaValida = (f: string | undefined) => (f && /^\d{4}-\d{2}-\d{2}$/.test(f) ? f : fechaLocal(0));

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params;
  const local = await obtenerLocal(slug);
  if (!local) return { title: 'Local no encontrado · Tuki' };
  const descripcion = `${local.nombre} en ${local.direccion}. Turnos online en Rafaela.`;
  return {
    title: `${local.nombre} · Tuki`,
    description: descripcion,
    openGraph: { title: local.nombre, description: descripcion, type: 'website', locale: 'es_AR', siteName: 'Tuki' },
  };
}

export default async function PaginaLocal({ params, searchParams }: { params: Promise<Params>; searchParams: Promise<Busqueda> }) {
  const { slug } = await params;
  const busqueda = await searchParams;
  const fecha = fechaValida(uno(busqueda.fecha));
  const local = await obtenerLocal(slug);
  if (!local) notFound();
  const extras = await extrasDelLocal(local.id);
  const disponibilidad = await Promise.all(local.recursos.map((r) => slotsDelRecurso(r.id, fecha)));
  const servicios = Object.entries(AMENITIES).filter(([k]) => local.amenities[k]).map(([, t]) => t);

  return (
    <main className="mx-auto flex w-full max-w-(--tuki-ancho-lectura) flex-col gap-10 px-4 py-8 sm:px-6">
      <nav aria-label="Volver">
        <Link href="/explorar" className="inline-flex min-h-12 items-center text-base text-texto-2 underline">Volver a explorar</Link>
      </nav>

      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-semibold tracking-tight text-marca">{local.nombre}</h1>
        <p className="text-base text-texto-2">{local.direccion}</p>
        {local.descripcion ? <p className="max-w-prose text-base text-texto">{local.descripcion}</p> : null}
        {servicios.length > 0 ? <p className="text-sm text-texto-2">Servicios: {servicios.join(', ')}</p> : null}
      </header>

      <section aria-labelledby="disp" className="flex flex-col gap-4">
        <div className="flex flex-col gap-3">
          <h2 id="disp" className="text-xl font-semibold text-texto">Horarios del día</h2>
          <form method="get" className="flex flex-wrap items-end gap-3" aria-label="Elegir día">
            <label htmlFor="fecha" className="flex flex-col gap-1 text-sm font-medium text-texto">
              Día
              <input id="fecha" name="fecha" type="date" defaultValue={fecha} className="min-h-12 rounded-md border border-linea bg-superficie px-3 text-base text-texto" />
            </label>
            <button type="submit" className="min-h-12 rounded-md bg-marca px-5 text-base font-semibold text-sobre-marca">Ver horarios</button>
          </form>
        </div>

        {local.recursos.length === 0 ? (
          <p className="text-base text-texto-2">Este local todavía no tiene canchas publicadas.</p>
        ) : (
          local.recursos.map((r, i) => {
            const slots = disponibilidad[i];
            return (
              <div key={r.id} className="flex flex-col gap-2 border-t border-linea pt-4">
                <h3 className="text-lg font-semibold text-texto">{r.nombre}</h3>
                <p className="text-sm text-texto-2">
                  {r.categoria?.nombre ?? ''}{r.categoria ? ' · ' : ''}{r.techada ? 'Techada' : 'Descubierta'}
                  {r.superficie ? ` · ${SUPERFICIES[r.superficie] ?? r.superficie}` : ''}<br />Turnos de {r.duracionMinutos} min
                </p>
                {slots.length === 0 ? (
                  <p className="text-base text-texto-2">No hay horarios cargados para este día.</p>
                ) : (
                  <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4" aria-label={`Horarios de ${r.nombre}`}>
                    {slots.map((s) => (
                      <li key={s.inicia.toISOString()}>
                        {s.disponible ? (
                          <Link
                            href={`/reservar?recurso=${encodeURIComponent(r.id)}&inicia=${encodeURIComponent(s.inicia.toISOString())}&slug=${encodeURIComponent(local.slug)}`}
                            className="flex min-h-12 flex-col justify-center rounded-md border border-marca px-3 text-sm text-texto hover:bg-marca-suave focus-visible:outline-none"
                            aria-label={`Reservar ${r.nombre} a las ${horaLocal(s.inicia)}, ${pesos(s.precioCentavos)}`}
                          >
                            <span className="font-semibold">{horaLocal(s.inicia)}</span>
                            <span className="text-texto-2">{pesos(s.precioCentavos)}</span>
                          </Link>
                        ) : (
                          <span className="flex min-h-12 flex-col justify-center rounded-md border border-linea px-3 text-sm text-texto-2">
                            <span>{horaLocal(s.inicia)}</span>
                            <span>Ocupado</span>
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })
        )}
        <p className="text-sm text-texto-2">Elegí un horario libre para reservar. Tenés 7 minutos para completar los datos.</p>
      </section>

      {extras.length > 0 ? (
        <section aria-labelledby="extras" className="flex flex-col gap-2">
          <h2 id="extras" className="text-xl font-semibold text-texto">Extras</h2>
          <ul className="flex flex-col divide-y divide-linea border-y border-linea">
            {extras.map((e) => (
              <li key={e.id} className="flex justify-between py-3 text-base text-texto">
                <span>{e.nombre}</span>
                <span className="text-texto-2">{pesos(e.precioCentavos)}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </main>
  );
}
