import Link from 'next/link';
import { PanelFiltros } from '@/components/PanelFiltros';
import { ICONO_CATEGORIA, Icono } from '@/components/Icon';
import { AMENITIES, CATEGORIAS, FRANJAS, SUPERFICIES, buscarLocales, fechaLocal, pesos, type Franja, type FiltrosExplorar } from '@/lib/publico';

export const metadata = { title: 'Explorar · Tuki', description: 'Canchas y turnos disponibles en Rafaela.' };

type Params = Record<string, string | string[] | undefined>;
const uno = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

function leerFiltros(p: Params): FiltrosExplorar {
  const franja = uno(p.franja);
  const techada = uno(p.techada);
  const superficie = uno(p.superficie);
  const fecha = uno(p.fecha);
  return {
    categoria: uno(p.categoria) || undefined,
    amenities: (Array.isArray(p.amenity) ? p.amenity : p.amenity ? [p.amenity] : []).filter((a) => a in AMENITIES),
    techada: techada === 'si' || techada === 'no' ? techada : undefined,
    superficie: superficie && superficie in SUPERFICIES ? superficie : undefined,
    fecha: fecha && /^\d{4}-\d{2}-\d{2}$/.test(fecha) ? fecha : fechaLocal(0),
    franja: franja && franja in FRANJAS ? (franja as Franja) : undefined,
  };
}

// Suma días a una fecha YYYY-MM-DD sin depender de la zona horaria del servidor.
function sumarDias(fecha: string, dias: number): string {
  const d = new Date(`${fecha}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}

const campo =
  'min-h-12 w-full rounded-sm border border-linea-fuerte bg-superficie px-3 text-base text-texto disabled:opacity-60';
const etiqueta = 'text-sm font-semibold text-texto';

export default async function Explorar({ searchParams }: { searchParams: Promise<Params> }) {
  const f = leerFiltros(await searchParams);
  const { locales, error } = await buscarLocales(f);
  const query = (extra: Record<string, string | null> = {}) => {
    const q = new URLSearchParams();
    if (f.categoria) q.set('categoria', f.categoria);
    f.amenities.forEach((a) => q.append('amenity', a));
    if (f.techada) q.set('techada', f.techada);
    if (f.superficie) q.set('superficie', f.superficie);
    if (f.franja) q.set('franja', f.franja);
    q.set('fecha', f.fecha);
    Object.entries(extra).forEach(([k, v]) => (v ? q.set(k, v) : q.delete(k)));
    return q.toString();
  };
  const activos = [f.categoria, f.techada, f.superficie, f.franja].filter(Boolean).length + f.amenities.length;
  const hayFiltros = activos > 0;

  const formulario = (
    <form method="get" action="/explorar" className="flex flex-col gap-5" aria-label="Filtros de búsqueda">
      <div className="flex flex-col gap-2">
        <label htmlFor="categoria" className={etiqueta}>Deporte o servicio</label>
        <select id="categoria" name="categoria" defaultValue={f.categoria ?? ''} className={campo}>
          <option value="">Todos</option>
          {CATEGORIAS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
        </select>
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor="fecha" className={etiqueta}>Día</label>
        <input id="fecha" name="fecha" type="date" defaultValue={f.fecha} className={campo} />
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor="franja" className={etiqueta}>Franja horaria</label>
        <select id="franja" name="franja" defaultValue={f.franja ?? ''} className={campo}>
          <option value="">Cualquiera</option>
          {(Object.keys(FRANJAS) as Franja[]).map((k) => <option key={k} value={k}>{FRANJAS[k].etiqueta}</option>)}
        </select>
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor="techada" className={etiqueta}>Techada</label>
        <select id="techada" name="techada" defaultValue={f.techada ?? ''} className={campo}>
          <option value="">Indiferente</option>
          <option value="si">Sí</option>
          <option value="no">No</option>
        </select>
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor="superficie" className={etiqueta}>Superficie</label>
        <select id="superficie" name="superficie" defaultValue={f.superficie ?? ''} className={campo}>
          <option value="">Cualquiera</option>
          {Object.entries(SUPERFICIES).map(([k, t]) => <option key={k} value={k}>{t}</option>)}
        </select>
      </div>
      <fieldset className="flex flex-col gap-1">
        <legend className={`${etiqueta} mb-1`}>Servicios del local</legend>
        {Object.entries(AMENITIES).map(([k, t]) => (
          <label key={k} className="flex min-h-12 items-center gap-3 text-base text-texto">
            <input type="checkbox" name="amenity" value={k} defaultChecked={f.amenities.includes(k)} className="size-5 accent-marca" />
            {t}
          </label>
        ))}
      </fieldset>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-2">
        <button type="submit" className="inline-flex min-h-12 items-center rounded-sm bg-marca px-6 text-base font-semibold text-sobre-marca hover:bg-marca/90 active:bg-marca/80">
          Aplicar filtros
        </button>
        {hayFiltros ? (
          <Link href="/explorar" className="inline-flex min-h-12 items-center text-base text-texto-2 underline underline-offset-4">
            Limpiar filtros
          </Link>
        ) : null}
      </div>
    </form>
  );

  return (
    <main className="mx-auto flex w-full max-w-(--tuki-ancho-escritorio) flex-col gap-10 px-4 pt-6 pb-24 sm:px-6 md:pb-16 lg:px-8">
      <header className="flex flex-col gap-3">
        <Link href="/" className="inline-flex min-h-12 w-fit items-center gap-2 text-base text-texto-2 underline underline-offset-4">
          <Icono nombre="volver" className="size-5" />
          Inicio
        </Link>
        <h1 className="text-[2.5rem] leading-[1.1] font-extrabold tracking-tight text-marca sm:text-5xl">Explorar turnos</h1>
        <p className="max-w-prose text-base text-texto-2">Locales publicados en Rafaela. Elegí día, franja y lo que necesitás.</p>
      </header>

      <div className="md:grid md:grid-cols-[15rem_minmax(0,1fr)] md:items-start md:gap-10 lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-12">
        <PanelFiltros activos={activos}>{formulario}</PanelFiltros>

        <section aria-live="polite" aria-label="Resultados" className="flex min-w-0 flex-col gap-6">
          {error ? (
            <p role="alert" className="border-t border-linea pt-6 text-base text-error">{error}</p>
          ) : locales.length === 0 ? (
            <div className="flex flex-col gap-4 border-t border-linea pt-6">
              <h2 className="text-2xl font-bold text-texto">No hay locales con esos filtros</h2>
              <p className="max-w-prose text-base text-texto-2">Probá con otro día o quitá algún filtro.</p>
              <ul className="flex flex-col">
                {f.franja ? (
                  <li>
                    <Link href={`/explorar?${query({ franja: null })}`} className="inline-flex min-h-12 items-center text-base font-semibold text-marca underline underline-offset-4">
                      Quitar la franja horaria
                    </Link>
                  </li>
                ) : null}
                {hayFiltros ? (
                  <li>
                    <Link href={`/explorar?fecha=${f.fecha}`} className="inline-flex min-h-12 items-center text-base font-semibold text-marca underline underline-offset-4">
                      Ver todos los locales de ese día
                    </Link>
                  </li>
                ) : null}
                <li>
                  <Link href={`/explorar?${query({ fecha: sumarDias(f.fecha, 1) })}`} className="inline-flex min-h-12 items-center text-base font-semibold text-marca underline underline-offset-4">
                    Buscar el día siguiente
                  </Link>
                </li>
              </ul>
            </div>
          ) : (
            <>
              <p className="text-sm text-texto-2">
                {locales.length} {locales.length === 1 ? 'local' : 'locales'} para ese día
              </p>
              <ul className="grid gap-x-8 lg:grid-cols-2 2xl:grid-cols-3">
                {locales.map((l) => (
                  <li key={l.id} className="flex flex-col gap-3 border-t border-linea py-6">
                    <Link href={`/v/${l.slug}?${query()}`} className="text-2xl font-bold text-marca underline-offset-4 hover:underline">
                      {l.nombre}
                    </Link>
                    <p className="flex items-start gap-2 text-sm text-texto-2">
                      <Icono nombre="ubicacion" className="mt-0.5 size-4 shrink-0" />
                      {l.direccion}
                    </p>
                    <p className="text-base text-texto">
                      {l.recursos.length} {l.recursos.length === 1 ? 'cancha' : 'canchas'} · desde{' '}
                      <span className="bg-acento px-1 font-bold tabular-nums box-decoration-clone text-texto">
                        {pesos(Math.min(...l.recursos.map((r) => r.precioBaseCentavos)))}
                      </span>{' '}
                      por turno
                    </p>
                    <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-texto-2">
                      {[...new Set(l.recursos.map((r) => r.categoria?.slug))].filter(Boolean).map((slug) => (
                        <span key={slug} className="inline-flex items-center gap-1">
                          <Icono nombre={ICONO_CATEGORIA[slug as string] ?? 'actividad'} className="size-4" />
                          {CATEGORIAS.find(([s]) => s === slug)?.[1]}
                        </span>
                      ))}
                    </p>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      </div>
    </main>
  );
}
