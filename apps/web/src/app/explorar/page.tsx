import Link from 'next/link';
import { AMENITIES, FRANJAS, SUPERFICIES, buscarLocales, fechaLocal, pesos, type Franja, type FiltrosExplorar } from '@/lib/publico';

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

const CATEGORIAS = [
  ['futbol-5', 'Fútbol 5'],
  ['futbol-7', 'Fútbol 7'],
  ['padel', 'Pádel'],
  ['tenis', 'Tenis'],
  ['basquet', 'Básquet'],
  ['lavadero-autos', 'Lavadero de autos'],
] as const;

const campo = 'min-h-12 w-full rounded-md border border-linea bg-superficie px-3 text-base text-texto focus-visible:outline-none';

export default async function Explorar({ searchParams }: { searchParams: Promise<Params> }) {
  const f = leerFiltros(await searchParams);
  const { locales, error } = await buscarLocales(f);
  const query = (extra: Record<string, string> = {}) => {
    const q = new URLSearchParams();
    if (f.categoria) q.set('categoria', f.categoria);
    f.amenities.forEach((a) => q.append('amenity', a));
    if (f.techada) q.set('techada', f.techada);
    if (f.superficie) q.set('superficie', f.superficie);
    if (f.franja) q.set('franja', f.franja);
    q.set('fecha', f.fecha);
    Object.entries(extra).forEach(([k, v]) => q.set(k, v));
    return q.toString();
  };

  return (
    <main className="mx-auto flex w-full max-w-(--tuki-ancho-lectura) flex-col gap-8 px-4 py-8 sm:px-6">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-semibold tracking-tight text-marca">Explorar turnos</h1>
        <p className="text-base text-texto-2">Locales publicados en Rafaela. Elegí día, franja y lo que necesitás.</p>
      </header>

      <form method="get" action="/explorar" className="grid gap-4 sm:grid-cols-2" aria-label="Filtros">
        <div className="flex flex-col gap-1">
          <label htmlFor="categoria" className="text-sm font-medium text-texto">Deporte o servicio</label>
          <select id="categoria" name="categoria" defaultValue={f.categoria ?? ''} className={campo}>
            <option value="">Todos</option>
            {CATEGORIAS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="fecha" className="text-sm font-medium text-texto">Día</label>
          <input id="fecha" name="fecha" type="date" defaultValue={f.fecha} className={campo} />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="franja" className="text-sm font-medium text-texto">Franja horaria</label>
          <select id="franja" name="franja" defaultValue={f.franja ?? ''} className={campo}>
            <option value="">Cualquiera</option>
            {(Object.keys(FRANJAS) as Franja[]).map((k) => <option key={k} value={k}>{FRANJAS[k].etiqueta}</option>)}
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="techada" className="text-sm font-medium text-texto">Techada</label>
          <select id="techada" name="techada" defaultValue={f.techada ?? ''} className={campo}>
            <option value="">Indiferente</option>
            <option value="si">Sí</option>
            <option value="no">No</option>
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="superficie" className="text-sm font-medium text-texto">Superficie</label>
          <select id="superficie" name="superficie" defaultValue={f.superficie ?? ''} className={campo}>
            <option value="">Cualquiera</option>
            {Object.entries(SUPERFICIES).map(([k, t]) => <option key={k} value={k}>{t}</option>)}
          </select>
        </div>
        <fieldset className="flex flex-col gap-2">
          <legend className="text-sm font-medium text-texto">Servicios del local</legend>
          <div className="grid grid-cols-2 gap-2">
            {Object.entries(AMENITIES).map(([k, t]) => (
              <label key={k} className="flex min-h-12 items-center gap-2 text-base text-texto">
                <input type="checkbox" name="amenity" value={k} defaultChecked={f.amenities.includes(k)} className="size-5 accent-marca" />
                {t}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="flex gap-3 sm:col-span-2">
          <button type="submit" className="min-h-12 rounded-md bg-marca px-5 text-base font-semibold text-sobre-marca">Buscar</button>
          <Link href="/explorar" className="inline-flex min-h-12 items-center px-3 text-base text-texto-2 underline">Limpiar filtros</Link>
        </div>
      </form>

      <section aria-live="polite" className="flex flex-col gap-4">
        {error ? (
          <p role="alert" className="text-base text-error">{error}</p>
        ) : locales.length === 0 ? (
          <p className="text-base text-texto-2">No hay locales que cumplan esos filtros. Probá con otro día o quitá algún filtro.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-linea border-y border-linea">
            {locales.map((l) => (
              <li key={l.id} className="flex flex-col gap-1 py-4">
                <Link href={`/v/${l.slug}?${query()}`} className="text-lg font-semibold text-marca underline-offset-4 hover:underline">{l.nombre}</Link>
                <p className="text-sm text-texto-2">{l.direccion}</p>
                <p className="text-sm text-texto-2">
                  {l.recursos.length} {l.recursos.length === 1 ? 'cancha' : 'canchas'} · desde {pesos(Math.min(...l.recursos.map((r) => r.precioBaseCentavos)))} por turno
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
