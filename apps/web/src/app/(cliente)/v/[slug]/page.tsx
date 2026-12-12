import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { EsqueletoCabecera, EsqueletoFilas } from '@/components/ui/Esqueleto';
import { ICONO_SERVICIO, Icono } from '@/components/Icon';
import { CabeceraBloque } from '@/components/cartel/CabeceraBloque';
import { deporteDeCategoria, type DeporteCancha } from '@/components/cartel/PlanoCancha';
import { clasesBoton } from '@/components/cartel/Boton';
import { Progreso } from '@/components/Progreso';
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
    <Suspense
      fallback={
        <main className="flex w-full flex-col pb-16" aria-busy="true" aria-label="Cargando el local">
          <EsqueletoCabecera />
          <div className="mx-auto flex w-full max-w-(--tuki-ancho-escritorio) flex-col gap-6 px-4 pt-8 sm:px-6 lg:px-8">
            <EsqueletoFilas filas={6} />
          </div>
        </main>
      }
    >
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

  // Planos de cancha de la cabecera: uno por deporte del local (como mucho dos), sin repetir.
  const planos = [...new Set(local.recursos.map((r) => deporteDeCategoria(r.categoria?.slug)).filter((d): d is DeporteCancha => d !== null))].slice(0, 2);
  const desdeCentavos = local.recursos.length ? Math.min(...local.recursos.map((r) => r.precioBaseCentavos)) : null;

  const urlLocal = `${ORIGEN}/v/${local.slug}?fecha=${fecha}`;
  const textoCompartir = `Turnos en ${local.nombre} (${local.ciudad.nombre}): ${urlLocal}`;

  const enlaceCabecera = 'inline-flex min-h-12 w-fit items-center gap-2 text-base text-sobre-bloque underline underline-offset-4';

  return (
    <main className="flex w-full flex-col pb-16">
      <JsonLd datos={jsonLdLocal(local)} />
      <CabeceraBloque
        compacta
        ancho="escritorio"
        planos={planos}
        antes={
          <nav aria-label="Volver">
            <Link href="/reservar" className={enlaceCabecera}>
              <Icono nombre="volver" className="size-5" />
              Volver a explorar
            </Link>
          </nav>
        }
        titulo={
          <span className="flex items-center gap-4">
            {logoUrl ? (
              <Image src={logoUrl} alt={`Logo de ${local.nombre}`} width={64} height={64} className="size-16 shrink-0 rounded-full border-2 border-sobre-bloque bg-superficie object-contain" />
            ) : null}
            <span>{local.nombre}</span>
          </span>
        }
        subtitulo={
          <div className="flex flex-col gap-2">
            <p className="flex items-start gap-2 text-sobre-bloque">
              <Icono nombre="ubicacion" className="mt-0.5 size-5 shrink-0" />
              <span>{[local.barrio, local.direccion].filter(Boolean).join(' · ')}</span>
            </p>
            {primero !== null && ultimo !== null ? (
              <p className="flex items-center gap-2">
                <Icono nombre="horario" className="size-5 shrink-0" />
                <span>
                  Turnos entre <span className="tabular-nums">{horaLocal(new Date(primero), zona)}</span> y{' '}
                  <span className="tabular-nums">{horaLocal(new Date(ultimo), zona)}</span>
                </span>
              </p>
            ) : null}
            {resenas && resenas.cantidad > 0 ? (
              <a href="#resenas" className="inline-flex min-h-12 w-fit items-center gap-2 text-sobre-bloque underline-offset-4 hover:underline">
                <Estrellas puntaje={resenas.promedio} className="size-5 text-bloque-acento" />
                <span className="font-semibold tabular-nums">{resenas.promedio.toLocaleString('es-AR', { minimumFractionDigits: 1 })}</span>
                <span className="text-sobre-bloque-2">· {resenas.cantidad} {resenas.cantidad === 1 ? 'reseña' : 'reseñas'}</span>
              </a>
            ) : null}
            {desdeCentavos !== null ? (
              <p className="flex items-baseline gap-2">
                <span className="text-sm">desde</span>
                <span className="text-2xl font-extrabold tabular-nums text-bloque-acento">{importe(desdeCentavos ?? 0, local.ciudad.moneda)}</span>
                <span className="text-sm">por turno</span>
              </p>
            ) : null}
          </div>
        }
        acciones={
          <>
            <a href="#disp" className={clasesBoton({ variante: 'acento', sombra: true })}>Ver horarios</a>
            {local.whatsapp ? (
              <a
                href={enlaceWhatsapp(local.whatsapp, `Hola, te escribo por Tuki por una cancha en ${local.nombre}.`)}
                target="_blank"
                rel="noopener noreferrer"
                className={clasesBoton({ variante: 'inverso' })}
              >
                Escribir por WhatsApp<span className="sr-only"> (se abre en otra pestaña)</span>
              </a>
            ) : null}
          </>
        }
      />

      <div className="mx-auto flex w-full max-w-(--tuki-ancho-escritorio) flex-col gap-10 px-4 pt-8 sm:px-6 lg:px-8">
        {fotos[0] ? (
          // Foto aprobada por Tuki. priority: es la imagen principal (LCP) de la página.
          <Image src={fotos[0].url} alt={`Foto de ${local.nombre}`} width={1600} height={900} sizes="(min-width: 1024px) 1100px, 100vw" priority className="aspect-[16/9] w-full rounded-sm border-2 border-linea object-cover sm:aspect-[3/1]" />
        ) : null}

        <section aria-label="Sobre el local" className="flex flex-col gap-5">
          {local.referenciaAcceso ? <p className="text-base text-texto-2">Cómo entrar: {local.referenciaAcceso}</p> : null}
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
            <a href={enlaceMapa(local.direccion, local.ciudad)} target="_blank" rel="noopener noreferrer" className={clasesBoton({ variante: 'secundario' })}>
              Cómo llegar<span className="sr-only"> (se abre en otra pestaña)</span>
            </a>
            <a href={`https://wa.me/?text=${encodeURIComponent(textoCompartir)}`} target="_blank" rel="noopener noreferrer" className={clasesBoton({ variante: 'secundario' })}>
              <Icono nombre="compartir" className="size-5" />
              Compartir por WhatsApp
              <span className="sr-only">(se abre en otra pestaña)</span>
            </a>
          </div>
        </section>

        <section id="disp" aria-labelledby="disp-titulo" className="flex scroll-mt-20 flex-col gap-6 border-t-4 border-bloque pt-6">
          <Progreso actual={0} />
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <h2 id="disp-titulo" className="text-2xl font-bold text-texto">Horarios del día</h2>
            <form method="get" className="flex flex-wrap items-end gap-3" aria-label="Elegir día">
              <label htmlFor="fecha" className="flex flex-col gap-2 text-sm font-semibold text-texto">
                Día
                <input
                  id="fecha"
                  name="fecha"
                  type="date"
                  defaultValue={fecha}
                  className="ct-campo font-normal"
                />
              </label>
              {duraciones.length > 1 ? (
                <label htmlFor="duracion" className="flex flex-col gap-2 text-sm font-semibold text-texto">
                  Duración
                  <select id="duracion" name="duracion" defaultValue={duracionVista} className="ct-select font-normal">
                    {duraciones.map((d) => <option key={d} value={d}>{d} minutos</option>)}
                  </select>
                </label>
              ) : null}
              <button type="submit" className={clasesBoton({ variante: 'primario' })}>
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
                <div key={r.id} className="flex flex-col gap-4 border-t-2 border-linea pt-6">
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
                              className="ct-turno ct-turno--libre"
                            >
                              <span className="text-base font-bold tabular-nums">{horaLocal(s.inicia, zona)}</span>
                              <span className="flex flex-col text-sm">
                                <span className="font-semibold">Libre</span>
                                <span className="tabular-nums text-texto-2">{importe(s.precioCentavos, local.ciudad.moneda)}</span>
                              </span>
                            </Link>
                          ) : (
                            <span className="ct-turno ct-turno--ocupado" aria-disabled="true">
                              <span className="text-base tabular-nums">{horaLocal(s.inicia, zona)}</span>
                              <span className="inline-flex items-center gap-1 text-sm font-semibold"><Icono nombre="cerrar" className="size-4" />Ocupado</span>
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
                  <Link href={`/torneos/${t.id}`} className="inline-flex min-h-12 w-fit items-center text-base font-semibold text-marca underline underline-offset-4">{t.nombre}</Link>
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
      </div>
    </main>
  );
}
