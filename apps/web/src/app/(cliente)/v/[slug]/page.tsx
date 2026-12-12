import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { EsqueletoPagina } from '@/components/ui/Esqueleto';
import { LogoDeporte, ICONO_SERVICIO, Icono, type Deporte } from '@/components/Icon';
import { AMENITIES, SUPERFICIES, enlaceMapa, enlaceWhatsapp, extrasDelLocal, fechaHoraLocal, fechaLocal, fotosDelLocal, horaLocal, importe, logoDelLocal, obtenerLocal, slotsDelRecurso, torneosDelLocal, resenasDelLocal, fechaConAnio } from '@/lib/publico';
import { Estrellas } from '@/components/Estrellas';
import { ReportarResena } from '@/components/ReportarResena';
import { JsonLd } from '@/components/JsonLd';
import { jsonLdLocal } from '@/lib/datos-estructurados';
import { metaPagina } from '@/lib/meta';

type Params = { slug: string };
type Busqueda = Record<string, string | string[] | undefined>;
const uno = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
const fechaValida = (f: string | undefined, zona: string) => (f && /^\d{4}-\d{2}-\d{2}$/.test(f) ? f : fechaLocal(zona, 0));
const ORIGEN = 'https://tuki-app.com.ar';

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params;
  const local = await obtenerLocal(slug);
  if (!local) return { title: 'Local no encontrado · Tuki', robots: { index: false } };
  const descripcion = `${local.nombre} en ${local.direccion}, ${local.ciudad.nombre}. Mirá los horarios libres y reservá tu turno online.`;
  return metaPagina({ titulo: `${local.nombre} · ${local.ciudad.nombre} · Tuki`, descripcion, ruta: `/v/${local.slug}` });
}

// Sin loading.tsx a propósito: la existencia del local se resuelve antes de empezar a enviar la página,
// así un local que no existe responde 404 real y no un 200 con el aviso.
export default async function PaginaLocal({ params, searchParams }: { params: Promise<Params>; searchParams: Promise<Busqueda> }) {
  const { slug } = await params;
  if (!(await obtenerLocal(slug))) notFound();
  return (
    <Suspense fallback={<EsqueletoPagina etiqueta="Cargando el local" filas={6} conMain={true} />}>
      <ContenidoLocal params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function ContenidoLocal({ params, searchParams }: { params: Promise<Params>; searchParams: Promise<Busqueda> }) {
  const { slug } = await params;
  const busqueda = await searchParams;
  const local = await obtenerLocal(slug);
  if (!local) notFound();
  const zona = local.ciudad.zona;
  const fecha = fechaValida(uno(busqueda.fecha), zona);
  // Todo en paralelo: antes eran tres esperas en fila.
  const [extras, fotos, logoUrl, torneos, resenas] = await Promise.all([extrasDelLocal(local.id), fotosDelLocal(local.id), logoDelLocal(local.id), torneosDelLocal(local.id), resenasDelLocal(local.id)]);
  // Duración elegida con el selector (60 o 90). Si la cancha no vende esa duración, muestra su base.
  const duraciones = [...new Set(local.recursos.flatMap((r) => r.duracionesPermitidas))].sort((a, b) => a - b);
  const pedida = Number(uno(busqueda.duracion));
  const duracionVista = duraciones.includes(pedida) ? pedida : (duraciones[0] ?? 0);
  const duracionDe = (r: { duracionesPermitidas: number[]; duracionMinutos: number }) =>
    r.duracionesPermitidas.includes(duracionVista) ? duracionVista : r.duracionMinutos;
  const disponibilidad = await Promise.all(local.recursos.map((r) => slotsDelRecurso(r.id, fecha, duracionDe(r))));
  const servicios = Object.entries(AMENITIES).filter(([k]) => local.amenities[k]);

  // Rango de horas del día: primer y último turno cargado entre todas las canchas.
  const todos = disponibilidad.flat();
  const primero = todos.length ? Math.min(...todos.map((s) => s.inicia.getTime())) : null;
  const ultimo = todos.length ? Math.max(...todos.map((s) => s.inicia.getTime())) : null;

  const primeraCategoria = local.recursos[0]?.categoria?.slug;
  const deporteBanda: Deporte | null = primeraCategoria === 'futbol-5' ? 'futbol5' : primeraCategoria === 'padel' ? 'padel' : primeraCategoria === 'tenis' ? 'tenis' : null;
  const desdeCentavos = local.recursos.length ? Math.min(...local.recursos.map((r) => r.precioBaseCentavos)) : null;

  const urlLocal = `${ORIGEN}/v/${local.slug}?fecha=${fecha}`;
  const textoCompartir = `Turnos en ${local.nombre} (${local.ciudad.nombre}): ${urlLocal}`;

  return (
    <main className="mx-auto flex w-full max-w-(--tuki-ancho-escritorio) flex-col gap-8 px-4 pt-4 pb-16 sm:px-6 lg:px-8">
      <JsonLd datos={jsonLdLocal(local)} />
      <nav aria-label="Volver">
        <Link href="/reservar" className="inline-flex min-h-12 items-center gap-2 text-base text-texto-2 underline underline-offset-4">
          <Icono nombre="volver" className="size-5" />
          Volver a explorar
        </Link>
      </nav>

      {fotos[0] ? (
        // Foto aprobada por Tuki. priority: es la imagen principal (LCP) de la página.
        <Image src={fotos[0].url} alt={`Foto de ${local.nombre}`} width={1600} height={900} sizes="(min-width: 1024px) 1100px, 100vw" priority className="-mx-4 aspect-[16/9] w-[calc(100%+2rem)] max-w-none object-cover sm:-mx-6 sm:aspect-[3/1] sm:w-[calc(100%+3rem)] lg:mx-0 lg:w-full lg:rounded-sm" />
      ) : deporteBanda ? (
        <div className="-mx-4 flex aspect-[16/9] items-center justify-center bg-bloque text-sobre-bloque sm:-mx-6 sm:aspect-[3/1] lg:mx-0 lg:rounded-sm">
          <LogoDeporte deporte={deporteBanda} className="h-2/3 w-auto" />
        </div>
      ) : null}

      <header className="flex flex-col gap-5 border-b border-linea pb-8">
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-4">
            {logoUrl ? (
              <Image src={logoUrl} alt={`Logo de ${local.nombre}`} width={64} height={64} className="size-16 shrink-0 rounded-full border border-linea object-contain bg-superficie" />
            ) : null}
            <h1 className="text-[2.5rem] leading-[1.1] font-extrabold tracking-tight text-marca sm:text-5xl">{local.nombre}</h1>
          </div>
          {resenas && resenas.cantidad > 0 ? (
            <a href="#resenas" className="inline-flex min-h-12 w-fit items-center gap-2 text-base text-texto underline-offset-4 hover:underline">
              <Estrellas puntaje={resenas.promedio} />
              <span className="font-semibold tabular-nums">{resenas.promedio.toLocaleString('es-AR', { minimumFractionDigits: 1 })}</span>
              <span className="text-texto-2">· {resenas.cantidad} {resenas.cantidad === 1 ? 'reseña' : 'reseñas'}</span>
            </a>
          ) : null}
          {desdeCentavos !== null ? (
            <p className="flex flex-col">
              <span className="text-sm text-texto-2">desde</span>
              <span className="text-[2.5rem] leading-none font-extrabold tabular-nums text-texto sm:text-5xl">{importe(desdeCentavos ?? 0, local.ciudad.moneda)}</span>
              <span className="text-sm text-texto-2">por turno</span>
            </p>
          ) : null}
          <p className="flex items-start gap-2 text-base text-texto">
            <Icono nombre="ubicacion" className="mt-0.5 size-5 shrink-0" />
            <span>{[local.barrio, local.direccion].filter(Boolean).join(' · ')}</span>
          </p>
          {local.referenciaAcceso ? <p className="text-base text-texto-2">Cómo entrar: {local.referenciaAcceso}</p> : null}
          {primero !== null && ultimo !== null ? (
            <p className="flex items-center gap-2 text-base text-texto">
              <Icono nombre="horario" className="size-5 shrink-0" />
              <span>
                Turnos entre <span className="tabular-nums">{horaLocal(new Date(primero), zona)}</span> y{' '}
                <span className="tabular-nums">{horaLocal(new Date(ultimo), zona)}</span>
              </span>
            </p>
          ) : null}
        </div>

        {local.descripcion ? <p className="max-w-prose text-base leading-6 text-texto-2">{local.descripcion}</p> : null}

        {servicios.length > 0 ? (
          <ul aria-label="Servicios del local" className="flex flex-wrap gap-x-6 gap-y-3">
            {servicios.map(([k, t]) => (
              <li key={k} className="inline-flex items-center gap-2 text-base text-texto">
                <Icono nombre={ICONO_SERVICIO[k] ?? 'ok'} className="size-5 text-marca" />
                {t}
              </li>
            ))}
          </ul>
        ) : null}

        <div className="flex flex-wrap gap-3">
          <a
            href={enlaceMapa(local.direccion, local.ciudad)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-12 items-center gap-2 rounded-sm border border-control-borde px-5 text-base font-semibold text-texto hover:bg-marca-suave active:bg-marca-suave"
          >
            Cómo llegar<span className="sr-only"> (se abre en otra pestaña)</span>
          </a>
          {local.whatsapp ? (
            <a
              href={enlaceWhatsapp(local.whatsapp, `Hola, te escribo por Tuki por una cancha en ${local.nombre}.`)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-12 items-center gap-2 rounded-sm bg-marca px-5 text-base font-semibold text-sobre-marca hover:bg-marca/90 active:bg-marca/80"
            >
              Escribir por WhatsApp<span className="sr-only"> (se abre en otra pestaña)</span>
            </a>
          ) : null}
          <a
            href={`https://wa.me/?text=${encodeURIComponent(textoCompartir)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-12 items-center gap-2 rounded-sm border border-marca px-5 text-base font-semibold text-marca hover:bg-marca-suave active:bg-marca-suave"
          >
            <Icono nombre="compartir" className="size-5" />
            Compartir por WhatsApp
            <span className="sr-only">(se abre en otra pestaña)</span>
          </a>
        </div>
      </header>

      <section aria-labelledby="disp" className="flex flex-col gap-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <h2 id="disp" className="text-2xl font-bold text-texto">Horarios del día</h2>
          <form method="get" className="flex flex-wrap items-end gap-3" aria-label="Elegir día">
            <label htmlFor="fecha" className="flex flex-col gap-2 text-sm font-semibold text-texto">
              Día
              <input
                id="fecha"
                name="fecha"
                type="date"
                defaultValue={fecha}
                className="min-h-12 rounded-sm border border-control-borde bg-superficie px-3 text-base font-normal text-texto"
              />
            </label>
            {duraciones.length > 1 ? (
              <label htmlFor="duracion" className="flex flex-col gap-2 text-sm font-semibold text-texto">
                Duración
                <select id="duracion" name="duracion" defaultValue={duracionVista} className="min-h-12 rounded-sm border border-control-borde bg-superficie px-3 text-base font-normal text-texto">
                  {duraciones.map((d) => <option key={d} value={d}>{d} minutos</option>)}
                </select>
              </label>
            ) : null}
            <button type="submit" className="inline-flex min-h-12 items-center rounded-sm bg-marca px-6 text-base font-semibold text-sobre-marca hover:bg-marca/90 active:bg-marca/80">
              Ver horarios
            </button>
          </form>
        </div>

        {local.recursos.length === 0 ? (
          <p className="text-base text-texto-2">Este local todavía no tiene canchas publicadas.</p>
        ) : (
          local.recursos.map((r, i) => {
            const slots = disponibilidad[i];
            const detalle = [
              r.categoria?.nombre,
              r.techada ? 'Techada' : 'Descubierta',
              r.superficie ? (SUPERFICIES[r.superficie] ?? r.superficie) : null,
              `Turnos de ${duracionDe(r)}\u00a0min`,
            ].filter(Boolean);
            return (
              <div key={r.id} className="flex flex-col gap-4 border-t border-linea pt-6">
                <div className="flex flex-col gap-1">
                  <h3 className="text-2xl font-bold text-texto">{r.nombre}</h3>
                  <p className="text-sm text-texto-2">{detalle.join(' · ')}</p>
                </div>

                {slots.length === 0 ? (
                  <p className="text-base text-texto-2">No hay horarios cargados para este día.</p>
                ) : (
                  <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6" aria-label={`Horarios de ${r.nombre}`}>
                    {slots.map((s) => (
                      <li key={s.inicia.toISOString()}>
                        {s.disponible ? (
                          <Link
                            href={`/reservar/turno?recurso=${encodeURIComponent(r.id)}&inicia=${encodeURIComponent(s.inicia.toISOString())}&slug=${encodeURIComponent(local.slug)}&duracion=${duracionDe(r)}`}
                            aria-label={`Reservar ${r.nombre} a las ${horaLocal(s.inicia, zona)}, ${importe(s.precioCentavos, local.ciudad.moneda)}`}
                            className="flex min-h-20 flex-col justify-between rounded-sm border border-marca bg-superficie p-3 text-texto hover:bg-marca-suave active:bg-marca-suave"
                          >
                            <span className="text-base font-bold tabular-nums">{horaLocal(s.inicia, zona)}</span>
                            <span className="flex flex-col text-sm">
                              <span className="font-semibold text-marca">Libre</span>
                              <span className="tabular-nums text-texto-2">{importe(s.precioCentavos, local.ciudad.moneda)}</span>
                            </span>
                          </Link>
                        ) : (
                          <span className="flex min-h-20 flex-col justify-between rounded-sm bg-linea p-3 text-texto-2" aria-disabled="true">
                            <span className="text-base tabular-nums">{horaLocal(s.inicia, zona)}</span>
                            <span className="text-sm font-semibold">Ocupado</span>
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
        <p className="text-sm text-texto-2">Elegí un horario libre. El turno se confirma en el paso siguiente.</p>
      </section>

      {torneos.length > 0 ? (
        <section aria-labelledby="torneos-local" className="flex flex-col gap-4">
          <h2 id="torneos-local" className="text-2xl font-bold text-texto">Torneos</h2>
          <ul className="grid gap-4 sm:grid-cols-2">
            {torneos.map((t) => (
              <li key={t.id} className="flex flex-col gap-2 border-t border-linea pt-4">
                <Link href={`/torneos/${t.id}`} className="text-lg font-semibold text-marca underline-offset-4 hover:underline">{t.nombre}</Link>
                <p className="text-sm text-texto-2">{fechaHoraLocal(t.inicio, zona)} · {t.cupos} equipos · {t.precioCentavos ? importe(t.precioCentavos, local.ciudad.moneda) : 'Sin costo'}</p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section id="resenas" aria-labelledby="resenas-titulo" className="flex scroll-mt-20 flex-col gap-4">
        <h2 id="resenas-titulo" className="text-2xl font-bold text-texto">Reseñas</h2>
        {resenas && resenas.cantidad > 0 ? (
          <>
            <p className="flex items-center gap-3 text-base text-texto">
              <Estrellas puntaje={resenas.promedio} className="size-6" />
              <span className="text-2xl font-extrabold tabular-nums">{resenas.promedio.toLocaleString('es-AR', { minimumFractionDigits: 1 })}</span>
              <span className="text-texto-2">de 5 · {resenas.cantidad} {resenas.cantidad === 1 ? 'reseña' : 'reseñas'} de quienes jugaron acá</span>
            </p>
            <ul className="flex flex-col">
              {resenas.ultimas.map((r) => (
                <li key={r.id} className="flex flex-col gap-1 border-t border-linea py-4">
                  <p className="flex flex-wrap items-center gap-x-3 text-base text-texto">
                    <Estrellas puntaje={r.puntaje} />
                    <span className="font-semibold">{r.puntaje} de 5</span>
                    <span className="text-texto-2">{r.autor} · {fechaConAnio(r.creadoEn, zona)}</span>
                  </p>
                  {r.comentario ? <p className="max-w-prose text-base text-texto">{r.comentario}</p> : null}
                  <ReportarResena resenaId={r.id} volver={`/v/${local.slug}#resenas`} />
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="border-t border-linea pt-4 text-base text-texto-2">Todavía no hay reseñas. Solo pueden opinar quienes completaron un turno acá.</p>
        )}
      </section>

      {extras.length > 0 ? (
        <section aria-labelledby="extras" className="flex flex-col gap-4">
          <h2 id="extras" className="text-2xl font-bold text-texto">Extras</h2>
          <ul className="grid gap-x-8 sm:grid-cols-2">
            {extras.map((e) => (
              <li key={e.id} className="flex items-baseline justify-between gap-4 border-t border-linea py-4 text-base text-texto">
                <span>{e.nombre}</span>
                <span className="font-semibold tabular-nums">{importe(e.precioCentavos, local.ciudad.moneda)}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </main>
  );
}
