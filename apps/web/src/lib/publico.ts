import { supabase } from '@tuki/core/src/backend/cliente';
import { disponibilidad, type SlotDisponible } from '@tuki/core/src/backend/reservas';

export const ZONA = 'America/Argentina/Buenos_Aires';

export type Franja = 'manana' | 'tarde' | 'noche';
export const FRANJAS: Record<Franja, { etiqueta: string; desde: number; hasta: number }> = {
  manana: { etiqueta: 'Mañana (6 a 12)', desde: 360, hasta: 720 },
  tarde: { etiqueta: 'Tarde (12 a 18)', desde: 720, hasta: 1080 },
  noche: { etiqueta: 'Noche (18 a 24)', desde: 1080, hasta: 1440 },
};

export const CATEGORIAS = [
  ['futbol-5', 'Fútbol 5'],
  ['futbol-7', 'Fútbol 7'],
  ['padel', 'Pádel'],
  ['tenis', 'Tenis'],
  ['basquet', 'Básquet'],
  ['lavadero-autos', 'Lavadero de autos'],
] as const;

export const AMENITIES: Record<string, string> = {
  vestuarios: 'Vestuarios',
  duchas: 'Duchas',
  estacionamiento: 'Estacionamiento',
  buffet: 'Buffet',
};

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

/** Fecha de hoy o de mañana en hora de Rafaela, formato YYYY-MM-DD. */
export function fechaLocal(desplazarDias = 0): string {
  const d = new Date(Date.now() + desplazarDias * 86_400_000);
  const partes = new Intl.DateTimeFormat('en-CA', { timeZone: ZONA, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(d);
  const v = (t: string) => partes.find((p) => p.type === t)?.value ?? '';
  return `${v('year')}-${v('month')}-${v('day')}`;
}

/** Fecha local YYYY-MM-DD de un instante concreto. */
export function fechaDeInstante(d: Date): string {
  const partes = new Intl.DateTimeFormat('en-CA', { timeZone: ZONA, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(d);
  const v = (t: string) => partes.find((x) => x.type === t)?.value ?? '';
  return `${v('year')}-${v('month')}-${v('day')}`;
}

/** Minutos desde medianoche en hora de Rafaela. */
export function minutosLocales(fecha: Date): number {
  const partes = new Intl.DateTimeFormat('en-GB', { timeZone: ZONA, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(fecha);
  const h = Number(partes.find((p) => p.type === 'hour')?.value ?? 0);
  const m = Number(partes.find((p) => p.type === 'minute')?.value ?? 0);
  return h * 60 + m;
}

export function horaLocal(fecha: Date): string {
  const m = minutosLocales(fecha);
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

export function pesos(centavos: number): string {
  return new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 }).format(centavos / 100);
}

export interface FiltrosExplorar {
  categoria?: string;
  amenities: string[];
  techada?: 'si' | 'no';
  superficie?: string;
  fecha: string;
  franja?: Franja;
}

export interface RecursoPublico {
  id: string;
  nombre: string;
  techada: boolean;
  superficie: string | null;
  duracionMinutos: number;
  precioBaseCentavos: number;
  categoria: { slug: string; nombre: string } | null;
}

export interface LocalPublico {
  id: string;
  slug: string;
  nombre: string;
  descripcion: string;
  direccion: string;
  amenities: Record<string, boolean>;
  recursos: RecursoPublico[];
}

type FilaLocal = {
  id: string;
  slug: string;
  nombre: string;
  descripcion: string;
  direccion: string;
  amenities: Record<string, boolean>;
  resources: Array<{
    id: string;
    nombre: string;
    techada: boolean;
    superficie: string | null;
    duracion_minutos: number;
    precio_base_centavos: number | string;
    activo: boolean;
    categories: { slug: string; nombre: string } | null;
  }>;
};

const SELECT_LOCAL = 'id, slug, nombre, descripcion, direccion, amenities, resources(id, nombre, techada, superficie, duracion_minutos, precio_base_centavos, activo, categories(slug, nombre))';

const aLocal = (f: FilaLocal): LocalPublico => ({
  id: f.id,
  slug: f.slug,
  nombre: f.nombre,
  descripcion: f.descripcion,
  direccion: f.direccion,
  amenities: f.amenities ?? {},
  recursos: (f.resources ?? [])
    .filter((r) => r.activo)
    .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
    .map((r) => ({
      id: r.id,
      nombre: r.nombre,
      techada: r.techada,
      superficie: r.superficie,
      duracionMinutos: r.duracion_minutos,
      precioBaseCentavos: Number(r.precio_base_centavos),
      categoria: r.categories,
    })),
});

/** Locales publicados que cumplen los filtros. Amenities usa el índice GIN de venues.amenities. */
export async function buscarLocales(f: FiltrosExplorar): Promise<{ locales: LocalPublico[]; error: string | null }> {
  let q = supabase.from('venues').select(SELECT_LOCAL).eq('estado', 'activo');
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
        const hay = slots.some((s) => s.disponible && minutosLocales(s.inicia) >= rango.desde && minutosLocales(s.inicia) < rango.hasta);
        if (hay) recursos.push(r);
      }
      if (recursos.length > 0) conTurno.push({ ...l, recursos });
    }
    locales = conTurno;
  }
  return { locales, error: null };
}

export async function obtenerLocal(slug: string): Promise<LocalPublico | null> {
  const { data, error } = await supabase.from('venues').select(SELECT_LOCAL).eq('slug', slug).eq('estado', 'activo').maybeSingle();
  if (error || !data) return null;
  return aLocal(data as unknown as FilaLocal);
}

export async function extrasDelLocal(venueId: string): Promise<Array<{ id: string; nombre: string; precioCentavos: number }>> {
  const { data, error } = await supabase.from('venue_extras').select('id, nombre, precio_centavos').eq('venue_id', venueId).eq('activo', true).order('nombre');
  if (error) return [];
  return (data ?? []).map((e) => ({ id: e.id, nombre: e.nombre, precioCentavos: Number(e.precio_centavos) }));
}

export async function slotsDelRecurso(recursoId: string, fecha: string): Promise<SlotDisponible[]> {
  return disponibilidad(recursoId, fecha);
}
