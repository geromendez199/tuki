import Link from 'next/link';
import { FormularioVivo } from '@/components/FormularioVivo';
import { PanelFiltros } from '@/components/PanelFiltros';
import { LogoDeporte, ETIQUETA_DEPORTE_POR_CATEGORIA, ICONO_CATEGORIA, Icono, type Deporte } from '@/components/Icon';
import { AMENITIES, CATEGORIAS, FRANJAS, SUPERFICIES, buscarLocales, fechaLocal, importe, type Franja, type FiltrosExplorar } from '@/lib/publico';
import { ciudadOIr, listarCiudadesActivas } from '@/lib/ciudad-servidor';
import { NOMBRE_PAIS, type Ciudad, type Pais } from '@/lib/ciudad';

export const metadata = { title: 'Explorar · Tuki', description: 'Canchas y turnos disponibles en tu ciudad.' };

type Params = Record<string, string | string[] | undefined>;
const uno = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
const DEPORTES_VISUALES = new Set(['futbol5', 'padel', 'tenis']);

function leerFiltros(p: Params, ciudad: Ciudad): FiltrosExplorar {
  const franja = uno(p.franja);
  const techada = uno(p.techada);
  const superficie = uno(p.superficie);
  const fecha = uno(p.fecha);
  return {
    categoria: uno(p.categoria) || undefined,
    amenities: (Array.isArray(p.amenity) ? p.amenity : p.amenity ? [p.amenity] : []).filter((a) => a in AMENITIES),
    techada: techada === 'si' || techada === 'no' ? techada : undefined,
    superficie: superficie && superficie in SUPERFICIES ? superficie : undefined,
    fecha: fecha && /^\d{4}-\d{2}-\d{2}$/.test(fecha) ? fecha : fechaLocal(ciudad.zona, 0),
    ciudad: ciudad.slug,
    franja: franja && franja in FRANJAS ? (franja as Franja) : undefined,
  };
}

// Suma días a una fecha YYYY-MM-DD sin depender de la zona horaria del servidor.
function sumarDias(fecha: string, dias: number): string {
  const d = new Date(`${fecha}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}

const etiquetaDia = (fecha: string, zona: string) => {
  const d = new Date(`${fecha}T12:00:00Z`);
  const semana = new Intl.DateTimeFormat('es-AR', { weekday: 'short', timeZone: zona }).format(d).replace('.', '');
  return { semana, numero: fecha.slice(8, 10) };
};

const campo = 'min-h-12 w-full rounded-sm border border-control-borde bg-superficie px-3 text-base text-texto';
const etiqueta = 'text-sm font-semibold text-texto';
const chip = 'inline-flex min-h-12 items-center gap-2 rounded-sm border px-4 text-base font-semibold';
const chipOff = `${chip} border-control-borde text-texto hover:bg-marca-suave active:bg-marca-suave`;
const chipOn = `${chip} border-marca bg-marca text-sobre-marca`;

export default async function Explorar({ searchParams }: { searchParams: Promise<Params> }) {
  const p = await searchParams;
  const ciudad = await ciudadOIr();
  const ciudades = await listarCiudadesActivas();
  const f = leerFiltros(p, ciudad);
  const hoy = fechaLocal(ciudad.zona, 0);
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
  const dias = [0, 1, 2, 3, 4, 5, 6].map((i) => sumarDias(hoy, i));

  // Filtros de texto y selección: se aplican en vivo. Deporte, día y franja viven en chips y tira de fechas.
  const controles = (
    <FormularioVivo ariaLabel="Filtros de búsqueda">
      <input type="hidden" name="categoria" value={f.categoria ?? ''} />
      <input type="hidden" name="fecha" value={f.fecha} />
      <input type="hidden" name="franja" value={f.franja ?? ''} />
      <fieldset className="flex flex-col gap-3">
        <legend className={`${etiqueta} mb-2`}>Techada</legend>
        <div className="grid grid-cols-3 gap-2">
          {[
            ['', 'Todas'],
            ['si', 'Techada'],
            ['no', 'Descubierta'],
          ].map(([v, t]) => (
            <label key={v} className="flex min-h-12 cursor-pointer items-center justify-center rounded-sm border border-control-borde px-2 text-sm font-semibold text-texto has-[:checked]:border-marca has-[:checked]:bg-marca has-[:checked]:text-sobre-marca has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-foco">
              <input type="radio" name="techada" value={v} defaultChecked={(f.techada ?? '') === v} className="sr-only" />
              {t}
            </label>
          ))}
        </div>
      </fieldset>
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
      {hayFiltros ? (
        <Link href={`/reservar?fecha=${f.fecha}`} className="inline-flex min-h-12 items-center text-base text-texto underline underline-offset-4">
          Quitar filtros
        </Link>
      ) : null}
    </FormularioVivo>
  );

  return (
    <main className="mx-auto flex w-full max-w-(--tuki-ancho-escritorio) flex-col gap-6 px-4 pt-4 pb-24 sm:px-6 md:pb-12 lg:px-8">
      <header className="flex flex-col gap-5">
        <div className="flex flex-col gap-3">
          <h1 className="text-[2.5rem] leading-[1.1] font-extrabold tracking-tight text-marca sm:text-5xl">Reservar una cancha</h1>
          <p className="max-w-prose text-base text-texto-2">Locales publicados en {ciudad.nombre}. Elegí deporte, día y franja.</p>
        </div>
        <form action="/ciudad/elegir" method="get" className="flex flex-wrap items-end gap-3" aria-label="País y ciudad">
          <div className="flex min-w-0 flex-1 flex-col gap-2 sm:max-w-xs">
            <label htmlFor="ciudad-elegida" className={etiqueta}>País y ciudad</label>
            <select id="ciudad-elegida" name="slug" defaultValue={ciudad.slug} className={campo}>
              {(['AR', 'ES'] as Pais[]).map((pais) => (
                <optgroup key={pais} label={NOMBRE_PAIS[pais]}>
                  {ciudades.filter((c) => c.pais === pais).map((c) => (
                    <option key={c.slug} value={c.slug}>{c.nombre}</option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>
          <button type="submit" className="inline-flex min-h-12 items-center rounded-sm border border-control-borde px-5 text-base font-semibold text-texto hover:bg-marca-suave">Cambiar ciudad</button>
        </form>
      </header>

      <nav aria-label="Deporte" className="-mx-4 overflow-x-auto px-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0">
        <ul className="flex w-max gap-2 pb-1">
          <li>
            <Link href={`/reservar?${query({ categoria: null })}`} aria-current={f.categoria ? undefined : 'page'} className={f.categoria ? chipOff : chipOn}>
              Todos
            </Link>
          </li>
          {CATEGORIAS.map(([slug, nombre]) => (
            <li key={slug}>
              <Link href={`/reservar?${query({ categoria: slug })}`} aria-current={f.categoria === slug ? 'page' : undefined} className={f.categoria === slug ? chipOn : chipOff}>
                <Icono nombre={ICONO_CATEGORIA[slug]} className="size-6" />
                {nombre}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <nav aria-label="Día" className="-mx-4 overflow-x-auto px-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0">
        <ul className="flex w-max gap-2 pb-1">
          {dias.map((d) => {
            const { semana, numero } = etiquetaDia(d, ciudad.zona);
            const seleccionado = d === f.fecha;
            return (
              <li key={d}>
                <Link
                  href={`/reservar?${query({ fecha: d })}`}
                  aria-current={seleccionado ? 'date' : undefined}
                  className={`${seleccionado ? chipOn : chipOff} flex-col justify-center gap-0 py-2 min-w-16`}
                >
                  <span className="text-sm">{d === hoy ? 'Hoy' : semana}</span>
                  <span className="text-base font-bold tabular-nums">{numero}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <nav aria-label="Franja horaria" className="flex flex-wrap gap-2">
        {[{ k: null, t: 'Cualquier hora' }, ...(Object.keys(FRANJAS) as Franja[]).map((k) => ({ k, t: FRANJAS[k].etiqueta }))].map(({ k, t }) => {
          const on = (f.franja ?? null) === k;
          return (
            <Link key={t} href={`/reservar?${query({ franja: k })}`} aria-current={on ? 'true' : undefined} className={on ? chipOn : chipOff}>
              {t}
            </Link>
          );
        })}
      </nav>

      <div className="md:grid md:grid-cols-[15rem_minmax(0,1fr)] md:items-start md:gap-10 lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-12">
        <PanelFiltros activos={activos} resultados={error ? 0 : locales.length}>{controles}</PanelFiltros>

        <section aria-label="Resultados" className="flex min-w-0 flex-col gap-6">
          {error ? (
            <div role="alert" className="flex flex-col gap-3 rounded-sm border border-error p-5">
              <p className="text-base font-semibold text-error">{error}</p>
              <Link href={`/reservar?${query()}`} className="inline-flex min-h-12 w-fit items-center rounded-sm border border-marca px-5 text-base font-semibold text-marca">
                Reintentar
              </Link>
            </div>
          ) : locales.length === 0 ? (
            <div className="flex flex-col gap-4 rounded-sm border border-dashed border-control-borde p-6">
              <h2 className="text-2xl font-bold text-texto">No hay locales con esos filtros</h2>
              <p className="max-w-prose text-base text-texto-2">Probá otro día o quitá algún filtro.</p>
              <ul className="flex flex-col">
                {f.franja ? (
                  <li>
                    <Link href={`/reservar?${query({ franja: null })}`} className="inline-flex min-h-12 items-center text-base font-semibold text-marca underline underline-offset-4">
                      Quitar la franja horaria
                    </Link>
                  </li>
                ) : null}
                {hayFiltros ? (
                  <li>
                    <Link href={`/reservar?fecha=${f.fecha}`} className="inline-flex min-h-12 items-center text-base font-semibold text-marca underline underline-offset-4">
                      Ver todos los locales de ese día
                    </Link>
                  </li>
                ) : null}
                <li>
                  <Link href={`/reservar?${query({ fecha: sumarDias(f.fecha, 1) })}`} className="inline-flex min-h-12 items-center text-base font-semibold text-marca underline underline-offset-4">
                    Buscar el día siguiente
                  </Link>
                </li>
              </ul>
            </div>
          ) : (
            <>
              <p className="text-sm text-texto-2" aria-live="polite">
                {locales.length} {locales.length === 1 ? 'local' : 'locales'} para ese día
              </p>
              <ul className="grid gap-6 lg:grid-cols-2 2xl:grid-cols-3">
                {locales.map((l) => {
                  const desde = Math.min(...l.recursos.map((r) => r.precioBaseCentavos));
                  const deportes = [...new Set(l.recursos.map((r) => r.categoria?.slug))].filter(Boolean) as string[];
                  const primero = ICONO_CATEGORIA[deportes[0] ?? ''];
                  const grafico = primero && DEPORTES_VISUALES.has(primero) ? (primero as Deporte) : null;
                  return (
                    <li key={l.id} className="flex flex-col overflow-hidden rounded-sm border border-linea bg-superficie">
                      <div className="flex aspect-[3/2] items-center justify-center bg-marca-suave text-marca">
                        {grafico ? <LogoDeporte deporte={grafico} className="h-3/5 w-auto" /> : null}
                      </div>
                      <div className="flex flex-1 flex-col gap-4 p-5">
                        <div className="flex flex-col gap-2">
                          <Link href={`/v/${l.slug}?${query()}`} className="text-2xl font-bold text-marca underline-offset-4 hover:underline">
                            {l.nombre}
                          </Link>
                          <p className="flex items-start gap-2 text-sm text-texto-2">
                            <Icono nombre="ubicacion" className="mt-0.5 size-4 shrink-0" />
                            {l.direccion}
                          </p>
                          <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-texto-2">
                            {deportes.map((slug) => (
                              <span key={slug} className="inline-flex items-center gap-1">
                                <Icono nombre={ICONO_CATEGORIA[slug]} className="size-4" />
                                {ETIQUETA_DEPORTE_POR_CATEGORIA[slug]}
                              </span>
                            ))}
                          </p>
                        </div>
                        <div className="mt-auto flex items-end justify-between gap-4 border-t border-linea pt-4">
                          <p className="flex flex-col">
                            <span className="text-sm text-texto-2">desde</span>
                            <span className="text-2xl font-bold tabular-nums text-texto">{importe(desde, l.ciudad.moneda)}</span>
                            <span className="text-sm text-texto-2">por turno</span>
                          </p>
                          <p className="text-sm text-texto-2">
                            {l.recursos.length} {l.recursos.length === 1 ? 'cancha' : 'canchas'}
                          </p>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </section>
      </div>
    </main>
  );
}
