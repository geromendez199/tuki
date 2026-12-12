import { instanteActual } from '@/lib/instante';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { supabase } from '@tuki/core/src/backend/cliente';
import { InscribirEquipo } from '@/components/InscribirEquipo';
import { MisInscripcionesTorneo } from '@/components/MisInscripcionesTorneo';
import { fechaHoraLocal, importe } from '@/lib/publico';
import { type Moneda } from '@/lib/ciudad';
import { CabeceraBloque } from '@/components/cartel/CabeceraBloque';
import { metaPagina } from '@/lib/meta';

type Params = { id: string };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const ESTADOS_PUBLICOS = ['publicado', 'inscripciones_abiertas', 'cerrado', 'en_curso', 'finalizado'];
const NIVELES: Record<string, string> = { principiante: 'Principiante', intermedio: 'Intermedio', avanzado: 'Avanzado', libre: 'Libre' };

async function cargarTorneo(id: string) {
  if (!UUID.test(id)) return null;
  const { data, error } = await supabase
    .from('torneos')
    .select('id, nombre, nivel, inicio, fin, cierre_inscripcion, cupos, precio_inscripcion_centavos, bases, estado, venues(nombre, slug, direccion, cities(zona_horaria, moneda))')
    .eq('id', id)
    .maybeSingle();
  if (error || !data) return null;
  // Solo se ve lo publicado: un borrador, uno en revisión o uno despublicado responde 404 aunque lo pida alguien del local.
  if (!ESTADOS_PUBLICOS.includes(data.estado)) return null;
  return data;
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { id } = await params;
  const t = await cargarTorneo(id);
  if (!t) return { title: 'Torneo no encontrado · Tuki', robots: { index: false } };
  const venue = Array.isArray(t.venues) ? t.venues[0] : t.venues;
  const lugar = venue ? ` en ${venue.nombre}` : '';
  return metaPagina({ titulo: `${t.nombre} · Torneo · Tuki`, descripcion: `Torneo ${t.nombre}${lugar}. Fechas, cupos, inscripción y bases.`, ruta: `/torneos/${id}` });
}

export default async function DetalleTorneo({ params }: { params: Promise<Params> }) {
  const { id } = await params;
  const t = await cargarTorneo(id);
  if (!t) notFound();
  const venue = t.venues as unknown as { nombre: string; slug: string; direccion: string; cities: { zona_horaria: string; moneda: string } | null } | null;
  const ciudadLocal = venue?.cities;
  if (!ciudadLocal) notFound();
  const zona = ciudadLocal.zona_horaria;
  const moneda = ciudadLocal.moneda as Moneda;
  const abierto = t.estado === 'inscripciones_abiertas' && new Date(t.cierre_inscripcion).getTime() > (await instanteActual());
  const precio = t.precio_inscripcion_centavos === null ? null : Number(t.precio_inscripcion_centavos);

  return (
    <main className="flex w-full flex-col pb-16">
      <CabeceraBloque
        compacta
        ancho="lectura"
        antes={
          <nav aria-label="Volver">
            <Link href="/torneos" className="inline-flex min-h-12 items-center text-base text-sobre-bloque underline underline-offset-4">Volver a torneos</Link>
          </nav>
        }
        titulo={t.nombre}
        subtitulo={
          <>
            {venue ? (
              <p className="text-sobre-bloque">
                <Link href={`/v/${venue.slug}`} className="underline underline-offset-4">{venue.nombre}</Link>
                <span className="text-sobre-bloque-2"> · {venue.direccion}</span>
              </p>
            ) : null}
            <p>{NIVELES[t.nivel] ?? t.nivel}</p>
          </>
        }
      />
      <div className="mx-auto flex w-full max-w-(--tuki-ancho-lectura) flex-col gap-8 px-4 pt-8 sm:px-6">

      <dl className="grid gap-4 sm:grid-cols-2">
        <div><dt className="text-sm text-texto-2">Inicio</dt><dd className="text-base font-semibold text-texto">{fechaHoraLocal(t.inicio, zona)}</dd></div>
        <div><dt className="text-sm text-texto-2">Fin</dt><dd className="text-base font-semibold text-texto">{fechaHoraLocal(t.fin, zona)}</dd></div>
        <div><dt className="text-sm text-texto-2">Cierre de inscripciones</dt><dd className="text-base font-semibold text-texto">{fechaHoraLocal(t.cierre_inscripcion, zona)}</dd></div>
        <div><dt className="text-sm text-texto-2">Equipos</dt><dd className="text-base font-semibold text-texto tabular-nums">{t.cupos} en total</dd></div>
        <div><dt className="text-sm text-texto-2">Inscripción</dt><dd className="text-base font-semibold text-texto tabular-nums">{precio === null || precio === 0 ? 'Sin costo' : importe(precio, moneda)}</dd></div>
      </dl>

      <section aria-labelledby="bases" className="flex flex-col gap-3">
        <h2 id="bases" className="text-2xl font-bold text-texto">Bases</h2>
        {t.bases ? (
          <p className="max-w-prose text-base leading-6 whitespace-pre-line text-texto">{t.bases}</p>
        ) : (
          <p className="text-base text-texto-2">El local todavía no cargó las bases.</p>
        )}
      </section>

      <section aria-labelledby="inscribir" className="flex flex-col gap-3 rounded-sm border border-linea p-5">
        <h2 id="inscribir" className="text-2xl font-bold text-texto">Inscribir un equipo</h2>
        {!abierto ? (
          <p className="text-base text-texto-2">
            {t.estado === 'inscripciones_abiertas' ? 'Las inscripciones ya cerraron.' : 'Las inscripciones todavía no están abiertas.'}
          </p>
        ) : (
          <>
            <p className="text-base text-texto">
              {precio && precio > 0
                ? 'Inscripción pendiente de confirmación por WhatsApp. No se cobra nada en línea.'
                : 'Inscripción sin costo, confirmada por WhatsApp con el local.'}
            </p>
            <InscribirEquipo torneoId={t.id} />
          </>
        )}
        {t.estado !== 'finalizado' ? <MisInscripcionesTorneo torneoId={t.id} /> : null}
      </section>
      </div>
    </main>
  );
}
