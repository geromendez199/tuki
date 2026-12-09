import { unstable_cache } from 'next/cache';
import { supabase } from '@tuki/core/src/backend/cliente';
import { disponibilidad, type SlotDisponible } from '@tuki/core/src/backend/reservas';

import { type Ciudad, type Moneda } from '@/lib/ciudad';

export type Franja = 'manana' | 'tarde' | 'noche';
export const FRANJAS: Record<Franja, { etiqueta: string; desde: number; hasta: number }> = {
  manana: { etiqueta: 'Mañana (6 a 12)', desde: 360, hasta: 720 },
  tarde: { etiqueta: 'Tarde (12 a 18)', desde: 720, hasta: 1080 },
  noche: { etiqueta: 'Noche (18 a 24)', desde: 1080, hasta: 1440 },
};

export const CATEGORIAS = [
  ['futbol-5', 'Fútbol 5'],
  ['padel', 'Pádel'],
  ['tenis', 'Tenis'],
] as const;

// Catálogo cerrado de servicios (privado.amenities_validas). Sólo estas claves, todas booleanas.
export const AMENITIES: Record<string, string> = {
  consumicion: 'Tiene consumición',
  venta: 'Vende en el lugar',
  espacio_social: 'Espacio social',
  banos: 'Baños',
  duchas: 'Duchas',
  alquiler_raquetas: 'Alquiler de raquetas',
  alquiler_paletas: 'Alquiler de paletas',
  alquiler_pelotas: 'Alquiler de pelotas',
  vestuarios: 'Vestuarios',
  estacionamiento: 'Estacionamiento',
  techada: 'Techada',
  buffet: 'Buffet',
};

// Servicios que se muestran como chips en la tarjeta del local (sólo los marcados).
export const SERVICIOS_TARJETA = ['consumicion', 'espacio_social', 'banos', 'alquiler_raquetas', 'alquiler_paletas', 'alquiler_pelotas'] as const;

export const SUPERFICIES: Record<string, string> = {
  cesped_sintetico: 'Césped sintético',
  cesped_natural: 'Césped natural',
  cemento: 'Cemento',
  arcilla: 'Arcilla',
  polvo_ladrillo: 'Polvo de ladrillo',
  parquet: 'Parquet',
  cristal: 'Cristal',
  otra: 'Otra',
};

/** Fecha de hoy o de mañana en la zona indicada, formato YYYY-MM-DD. */
export function fechaLocal(zona: string, desplazarDias = 0): string {
  const d = new Date(Date.now() + desplazarDias * 86_400_000);
  const partes = new Intl.DateTimeFormat('en-CA', { timeZone: zona, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(d);
  const v = (t: string) => partes.find((p) => p.type === t)?.value ?? '';
  return `${v('year')}-${v('month')}-${v('day')}`;
}

/** Fecha local YYYY-MM-DD de un instante concreto. */
export function fechaDeInstante(d: Date, zona: string): string {
  const partes = new Intl.DateTimeFormat('en-CA', { timeZone: zona, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(d);
  const v = (t: string) => partes.find((x) => x.type === t)?.value ?? '';
  return `${v('year')}-${v('month')}-${v('day')}`;
}

/** Minutos desde medianoche en la zona indicada. */
export function minutosLocales(fecha: Date, zona: string): number {
  const partes = new Intl.DateTimeFormat('en-GB', { timeZone: zona, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(fecha);
  const h = Number(partes.find((p) => p.type === 'hour')?.value ?? 0);
  const m = Number(partes.find((p) => p.type === 'minute')?.value ?? 0);
  return h * 60 + m;
}

export function horaLocal(fecha: Date, zona: string): string {
  const m = minutosLocales(fecha, zona);
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

/** Importe en centavos con la moneda de la ciudad: "$ 15.000" o "15 €". */
export function importe(centavos: number, moneda: Moneda): string {
  const locale = moneda === 'EUR' ? 'es-ES' : 'es-AR';
  return new Intl.NumberFormat(locale, { style: 'currency', currency: moneda, maximumFractionDigits: 0 }).format(centavos / 100);
}

/** "8 dic 2026" en la zona del local. */
export function fechaConAnio(iso: string | Date, zona: string): string {
  const locale = zona.startsWith('Europe/') ? 'es-ES' : 'es-AR';
  return new Intl.DateTimeFormat(locale, { timeZone: zona, day: 'numeric', month: 'short', year: 'numeric' }).format(typeof iso === 'string' ? new Date(iso) : iso).replace('.', '');
}

export interface FiltrosExplorar {
  categoria?: string;
  amenities: string[];
  techada?: 'si' | 'no';
  superficie?: string;
  fecha: string;
  franja?: Franja;
  /** Slug de la ciudad (cities.slug). Los locales se listan por ciudad. */
  ciudad: string;
}

export interface RecursoPublico {
  id: string;
  nombre: string;
  techada: boolean;
  superficie: string | null;
  duracionMinutos: number;
  duracionesPermitidas: number[];
  precioBaseCentavos: number;
  categoria: { slug: string; nombre: string } | null;
  /** Deporte de la cancha (id de categories). Sirve para ofrecer otras canchas del mismo deporte. */
  categoriaId: string | null;
}

export interface LocalPublico {
  id: string;
  slug: string;
  nombre: string;
  descripcion: string;
  direccion: string;
  barrio: string | null;
  referenciaAcceso: string | null;
  latitud: number | null;
  longitud: number | null;
  /** WhatsApp del local, o null si no lo cargó o lo tiene pausado. */
  whatsapp: string | null;
  amenities: Record<string, boolean>;
  recursos: RecursoPublico[];
  ciudad: Ciudad;
  /** Medios de cobro del local: mercadopago, transferencia, efectivo. */
  medios: string[];
  /** Horas antes del turno hasta las que el jugador puede cancelar o reprogramar. */
  cancelacionHoras: number;
}

type FilaLocal = {
  id: string;
  slug: string;
  nombre: string;
  descripcion: string;
  direccion: string;
  barrio: string | null;
  referencia_acceso: string | null;
  latitud: number | string | null;
  longitud: number | string | null;
  whatsapp: string | null;
  pausado_whatsapp: boolean;
  amenities: Record<string, boolean>;
  medios_cobro: string[];
  cancelacion_horas: number;
  cities: { id: string; slug: string; nombre: string; provincia: string; pais: 'AR' | 'ES'; moneda: Moneda; zona_horaria: string };
  resources: Array<{
    id: string;
    nombre: string;
    techada: boolean;
    superficie: string | null;
    duracion_minutos: number;
    duraciones_permitidas: number[] | null;
    precio_base_centavos: number | string;
    activo: boolean;
    category_id: string;
    categories: { slug: string; nombre: string } | null;
  }>;
};

const SELECT_LOCAL = 'id, slug, nombre, descripcion, direccion, barrio, referencia_acceso, latitud, longitud, whatsapp, pausado_whatsapp, amenities, medios_cobro, cancelacion_horas, cities!inner(id, slug, nombre, provincia, pais, moneda, zona_horaria), resources(id, nombre, techada, superficie, duracion_minutos, duraciones_permitidas, precio_base_centavos, activo, category_id, categories(slug, nombre))';

const numero = (v: number | string | null): number | null => (v === null ? null : Number(v));

const aLocal = (f: FilaLocal): LocalPublico => ({
  id: f.id,
  slug: f.slug,
  nombre: f.nombre,
  descripcion: f.descripcion,
  direccion: f.direccion,
  barrio: f.barrio,
  referenciaAcceso: f.referencia_acceso,
  latitud: numero(f.latitud),
  longitud: numero(f.longitud),
  whatsapp: f.pausado_whatsapp ? null : f.whatsapp,
  amenities: f.amenities ?? {},
  medios: f.medios_cobro ?? [],
  cancelacionHoras: f.cancelacion_horas,
  ciudad: {
    id: f.cities.id,
    slug: f.cities.slug,
    nombre: f.cities.nombre,
    provincia: f.cities.provincia,
    pais: f.cities.pais,
    moneda: f.cities.moneda,
    zona: f.cities.zona_horaria,
  },
  recursos: (f.resources ?? [])
    .filter((r) => r.activo)
    .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
    .map((r) => ({
      id: r.id,
      nombre: r.nombre,
      techada: r.techada,
      superficie: r.superficie,
      duracionMinutos: r.duracion_minutos,
      // Duraciones que se venden (la base incluida). Sin lista cargada, sólo la base.
      duracionesPermitidas: r.duraciones_permitidas ?? [r.duracion_minutos],
      precioBaseCentavos: Number(r.precio_base_centavos),
      categoria: r.categories,
      categoriaId: r.category_id,
    })),
});

// Caché de datos casi estáticos de las vistas públicas (ficha del local, fotos, categorías). Los horarios disponibles NO pasan por
// acá: slotsDelRecurso y buscarLocales con franja siempre consultan la base. Un cambio del local tarda hasta `segundos` en verse.
// Si la consulta falla, la función interna lanza y Next no guarda nada: el error no queda cacheado.
const TAG_LOCALES = 'locales';
function cacheado<A extends unknown[], R>(clave: string, segundos: number, fn: (...a: A) => Promise<R>, alFallar: R): (...a: A) => Promise<R> {
  const envuelta = unstable_cache(fn, [clave], { revalidate: segundos, tags: [TAG_LOCALES] });
  return async (...a: A) => {
    try {
      return await envuelta(...a);
    } catch {
      return alFallar;
    }
  };
}

/** Locales publicados que cumplen los filtros. Amenities usa el índice GIN de venues.amenities. */
export async function buscarLocales(f: FiltrosExplorar): Promise<{ locales: LocalPublico[]; error: string | null }> {
  let q = supabase.from('venues').select(SELECT_LOCAL).eq('estado', 'activo').eq('cities.slug', f.ciudad);
  for (const a of f.amenities) q = q.contains('amenities', { [a]: true });
  const { data, error } = await q.order('nombre');
  if (error) return { locales: [], error: 'No pudimos cargar los locales. Probá de nuevo en un momento.' };

  let locales = ((data ?? []) as unknown as FilaLocal[]).map(aLocal);
  locales = locales
    .map((l) => ({
      ...l,
      recursos: l.recursos.filter(
        (r) =>
          (!f.categoria || r.categoria?.slug === f.categoria) &&
          (f.techada === undefined || r.techada === (f.techada === 'si')) &&
          (!f.superficie || r.superficie === f.superficie),
      ),
    }))
    .filter((l) => l.recursos.length > 0);

  if (f.franja) {
    const rango = FRANJAS[f.franja];
    const conTurno: LocalPublico[] = [];
    for (const l of locales) {
      const recursos: RecursoPublico[] = [];
      for (const r of l.recursos) {
        const slots = await disponibilidad(r.id, f.fecha);
        const hay = slots.some((s) => s.disponible && minutosLocales(s.inicia, l.ciudad.zona) >= rango.desde && minutosLocales(s.inicia, l.ciudad.zona) < rango.hasta);
        if (hay) recursos.push(r);
      }
      if (recursos.length > 0) conTurno.push({ ...l, recursos });
    }
    locales = conTurno;
  }
  return { locales, error: null };
}

export async function obtenerLocalPorId(venueId: string): Promise<LocalPublico | null> {
  const { data, error } = await supabase.from('venues').select(SELECT_LOCAL).eq('id', venueId).eq('estado', 'activo').maybeSingle();
  if (error || !data) return null;
  return aLocal(data as unknown as FilaLocal);
}

async function consultarLocal(slug: string): Promise<LocalPublico | null> {
  const { data, error } = await supabase.from('venues').select(SELECT_LOCAL).eq('slug', slug).eq('estado', 'activo').maybeSingle();
  if (error) throw error;
  return data ? aLocal(data as unknown as FilaLocal) : null;
}

/** Ficha pública del local, con hasta 60 s de caché. Para lo que cobra o confirma usar obtenerLocalActual. */
export const obtenerLocal = cacheado<[string], LocalPublico | null>('obtener-local', 60, consultarLocal, null);

/** Igual que obtenerLocal pero siempre desde la base (flujo de reserva). */
export async function obtenerLocalActual(slug: string): Promise<LocalPublico | null> {
  return consultarLocal(slug).catch(() => null);
}

// La URL firmada dura 1 h y la caché 15 min: nunca se sirve una URL vencida, y la URL se mantiene estable entre visitas
// (importa para el optimizador de imágenes, que guarda una copia por URL).
export const fotosDelLocal = cacheado<[string], Array<{ url: string }>>(
  'fotos-del-local',
  900,
  async (venueId) => {
    const { data, error } = await supabase.from('venue_fotos').select('path').eq('venue_id', venueId).eq('estado', 'aprobada').order('orden');
    if (error) throw error;
    if (!data?.length) return [];
    const firmadas = await Promise.all(data.map((f) => supabase.storage.from('locales-fotos').createSignedUrl(f.path, 3600)));
    return firmadas.flatMap((r) => (r.data ? [{ url: r.data.signedUrl }] : []));
  },
  [],
);

/** Logo aprobado del local, con URL firmada, o null si no hay uno aprobado. */
export const logoDelLocal = cacheado<[string], string | null>(
  'logo-del-local',
  900,
  async (venueId) => {
    const { data, error } = await supabase.from('venues').select('logo_path').eq('id', venueId).eq('logo_estado', 'aprobado').maybeSingle();
    if (error) throw error;
    if (!data?.logo_path) return null;
    const { data: firmada } = await supabase.storage.from('locales-logos').createSignedUrl(data.logo_path, 3600);
    return firmada?.signedUrl ?? null;
  },
  null,
);

export const extrasDelLocal = cacheado<[string], Array<{ id: string; nombre: string; precioCentavos: number }>>(
  'extras-del-local',
  60,
  async (venueId) => {
    const { data, error } = await supabase.from('venue_extras').select('id, nombre, precio_centavos').eq('venue_id', venueId).eq('activo', true).order('nombre');
    if (error) throw error;
    return (data ?? []).map((e) => ({ id: e.id, nombre: e.nombre, precioCentavos: Number(e.precio_centavos) }));
  },
  [],
);

export async function slotsDelRecurso(recursoId: string, fecha: string, duracionMinutos?: number): Promise<SlotDisponible[]> {
  return disponibilidad(recursoId, fecha, duracionMinutos);
}

// ---------------------------------------------------------------------------------------------
// Torneos y buscadores (lectura pública por RPC). Inscribirse o publicar requiere sesión.
// ---------------------------------------------------------------------------------------------
export interface TorneoPublico {
  id: string;
  nombre: string;
  deporte: string;
  categoryId: string;
  complejo: string;
  nivel: string;
  inicio: string;
  fin: string;
  cierreInscripcion: string;
  cupos: number;
  cuposLibres: number;
  precioCentavos: number | null;
  estado: string;
  ciudadSlug: string;
  zona: string;
  moneda: Moneda;
}

/** Categorías activas con su id (el filtro del servidor usa el id, no el slug). */
export const categoriasActivas = cacheado<[], Array<{ id: string; slug: string; nombre: string }>>(
  'categorias-activas',
  600,
  async () => {
    const { data, error } = await supabase.from('categories').select('id, slug, nombre').eq('activa', true).order('nombre');
    if (error) throw error;
    return (data ?? []).filter((c) => c.slug !== 'servicio-por-horario');
  },
  [],
);

export async function listarTorneos(f: { categoriaId?: string; nivel?: string; ciudad?: string }): Promise<{ torneos: TorneoPublico[]; error: string | null }> {
  const { data, error } = await supabase.rpc('listar_torneos', {
    p_category_id: f.categoriaId || undefined,
    p_nivel: f.nivel || undefined,
    p_ciudad_slug: f.ciudad || undefined,
  });
  if (error) return { torneos: [], error: 'No pudimos cargar los torneos. Probá de nuevo en un momento.' };
  const torneos = (data ?? []).map((t) => ({
    id: t.id,
    nombre: t.nombre,
    deporte: t.deporte,
    categoryId: t.category_id,
    complejo: t.complejo,
    nivel: t.nivel,
    inicio: t.inicio,
    fin: t.fin,
    cierreInscripcion: t.cierre_inscripcion,
    cupos: Number(t.cupos),
    cuposLibres: Number(t.cupos_libres),
    precioCentavos: t.precio_inscripcion_centavos === null ? null : Number(t.precio_inscripcion_centavos),
    estado: t.estado,
    ciudadSlug: t.ciudad_slug,
    zona: t.zona_horaria,
    moneda: t.moneda as Moneda,
  }));
  return { torneos, error: null };
}

export interface BusquedaPublica {
  id: string;
  tipo: 'completar_equipo' | 'buscar_rival';
  deporte: string;
  categoryId: string;
  fecha: string;
  franja: string;
  nivel: string;
  cupos: number;
  texto: string | null;
  complejo: string | null;
  autor: string;
  expiraEn: string;
  ciudadSlug: string | null;
  zona: string | null;
  moneda: Moneda | null;
}

export async function listarBusquedas(f: { tipo?: string; franja?: string; ciudad?: string }): Promise<{ busquedas: BusquedaPublica[]; error: string | null }> {
  const { data, error } = await supabase.rpc('listar_busquedas', {
    p_tipo: f.tipo || undefined,
    p_franja: f.franja || undefined,
    p_ciudad_slug: f.ciudad || undefined,
  });
  if (error) return { busquedas: [], error: 'No pudimos cargar las publicaciones. Probá de nuevo en un momento.' };
  return {
    busquedas: (data ?? []).map((b) => ({
      id: b.id,
      tipo: b.tipo as BusquedaPublica['tipo'],
      deporte: b.deporte,
      categoryId: b.category_id,
      fecha: b.fecha,
      franja: b.franja,
      nivel: b.nivel,
      cupos: Number(b.cupos),
      texto: b.texto,
      complejo: b.complejo,
      autor: b.autor,
      expiraEn: b.expira_en,
      ciudadSlug: b.ciudad_slug,
      zona: b.zona_horaria,
      moneda: (b.moneda as Moneda | null) ?? null,
    })),
    error: null,
  };
}

export interface EnlaceTurno {
  complejo: string;
  cancha: string;
  deporte: string;
  iniciaEn: string;
  terminaEn: string;
  estado: 'confirmado' | 'en_proceso';
  zona: string;
}

/** Datos sanitizados de un turno compartido. Null si el enlace no existe, venció o fue revocado. */
export async function enlaceTurno(token: string): Promise<EnlaceTurno | null> {
  if (!/^[0-9a-f]{64}$/.test(token)) return null;
  const { data, error } = await supabase.rpc('enlace_turno_publico', { p_token: token });
  if (error || !data || data.length === 0) return null;
  const t = data[0];
  return {
    complejo: t.complejo,
    cancha: t.cancha,
    deporte: t.deporte,
    iniciaEn: t.inicia_en,
    terminaEn: t.termina_en,
    estado: t.estado_publico === 'confirmado' ? 'confirmado' : 'en_proceso',
    zona: t.zona_horaria,
  };
}

/** Fecha y hora de un instante en la zona indicada, p. ej. "sáb 13 dic · 19:00". */
export function fechaHoraLocal(iso: string | Date, zona: string): string {
  const d = typeof iso === 'string' ? new Date(iso) : iso;
  const locale = zona.startsWith('Europe/') ? 'es-ES' : 'es-AR';
  const fecha = new Intl.DateTimeFormat(locale, { timeZone: zona, weekday: 'short', day: 'numeric', month: 'short' }).format(d).replace('.', '');
  return `${fecha} · ${horaLocal(d, zona)}`;
}

/** Fecha corta de una fecha YYYY-MM-DD ya en hora local (sin zona horaria del servidor). */
export function fechaCorta(ymd: string): string {
  const [y, m, d] = ymd.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d, 12));
  return new Intl.DateTimeFormat('es-AR', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short' }).format(dt).replace('.', '');
}

/** Enlace de WhatsApp con mensaje prellenado. El número ya viene validado (+549...). */
export function enlaceWhatsapp(numero: string, mensaje: string): string {
  return `https://wa.me/${numero.replace(/\D/g, '')}?text=${encodeURIComponent(mensaje)}`;
}

/** Enlace para "Cómo llegar": abre el mapa con la dirección cargada por el local y su ciudad. */
export function enlaceMapa(direccion: string, ciudad: Ciudad): string {
  const pais = ciudad.pais === 'ES' ? 'España' : 'Argentina';
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${direccion}, ${ciudad.nombre}, ${ciudad.provincia}, ${pais}`)}`;
}

/** Torneos publicados o con inscripciones del local (lectura pública; sin inscriptos). */
export async function torneosDelLocal(venueId: string): Promise<Array<{ id: string; nombre: string; inicio: string; cupos: number; precioCentavos: number | null; estado: string }>> {
  const { data, error } = await supabase
    .from('torneos')
    .select('id, nombre, inicio, cupos, precio_inscripcion_centavos, estado')
    .eq('venue_id', venueId)
    .in('estado', ['publicado', 'inscripciones_abiertas', 'cerrado', 'en_curso'])
    .order('inicio');
  if (error) return [];
  return (data ?? []).map((t) => ({
    id: t.id,
    nombre: t.nombre,
    inicio: t.inicio,
    cupos: t.cupos,
    precioCentavos: t.precio_inscripcion_centavos === null ? null : Number(t.precio_inscripcion_centavos),
    estado: t.estado,
  }));
}

export type ResenaPublica = { id: string; puntaje: number; comentario: string | null; creadoEn: string; autor: string };
export type ResenasLocal = { promedio: number; cantidad: number; ultimas: ResenaPublica[] };

/** Promedio, cantidad y últimas reseñas del local. Lectura pública por RPC (el autor sale como nombre e inicial). */
export async function resenasDelLocal(venueId: string, limite = 10): Promise<ResenasLocal | null> {
  const { data, error } = await supabase.rpc('resenas_local', { p_venue_id: venueId, p_limite: limite });
  if (error || !data || typeof data !== 'object' || Array.isArray(data)) return null;
  const d = data as { promedio?: unknown; cantidad?: unknown; ultimas?: unknown };
  const ultimas = Array.isArray(d.ultimas) ? d.ultimas : [];
  return {
    promedio: Number(d.promedio ?? 0),
    cantidad: Number(d.cantidad ?? 0),
    ultimas: ultimas.map((r: { id: string; puntaje: number; comentario: string | null; creado_en: string; autor: string }) => ({
      id: r.id,
      puntaje: Number(r.puntaje),
      comentario: r.comentario ?? null,
      creadoEn: r.creado_en,
      autor: r.autor,
    })),
  };
}
