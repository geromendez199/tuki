// Torneos del local (panel): lectura por RPC del equipo y escrituras por RPC security definer.
// El servidor valida permisos (titular y encargado), fechas, cupos y las transiciones de estado.
import { supabase } from '@tuki/core/src/backend/cliente';
import { FichaLocal, ErrorPanel } from '@/types/panel';
import { aErrorPanel } from './base';
import { instanteLocal } from './turnos';

export type NivelTorneo = 'principiante' | 'intermedio' | 'avanzado' | 'libre';
export type EstadoTorneo = 'borrador' | 'en_revision' | 'publicado' | 'inscripciones_abiertas' | 'cerrado' | 'en_curso' | 'finalizado' | 'pausado';
export type EstadoInscripcion = 'pendiente' | 'confirmada' | 'cancelada';

export const NIVELES_TORNEO: { valor: NivelTorneo; texto: string }[] = [
  { valor: 'libre', texto: 'Libre' },
  { valor: 'principiante', texto: 'Principiante' },
  { valor: 'intermedio', texto: 'Intermedio' },
  { valor: 'avanzado', texto: 'Avanzado' },
];

export const ETIQUETA_ESTADO_TORNEO: Record<EstadoTorneo, string> = {
  borrador: 'Borrador',
  en_revision: 'En revisión de Tuki',
  publicado: 'Publicado',
  inscripciones_abiertas: 'Inscripciones abiertas',
  cerrado: 'Inscripciones cerradas',
  en_curso: 'En curso',
  finalizado: 'Finalizado',
  pausado: 'Despublicado',
};

export type TorneoPanel = {
  readonly id: string;
  nombre: string;
  categoriaId: string;
  deporte: string;
  nivel: NivelTorneo;
  inicio: string;
  fin: string;
  cierreInscripcion: string;
  cupos: number;
  /** Centavos; null cuando la inscripción no tiene costo cargado. */
  precioCentavos: number | null;
  bases: string;
  estado: EstadoTorneo;
  pendientes: number;
  confirmadas: number;
};

export type InscriptoPanel = {
  readonly id: string;
  equipo: string;
  whatsapp: string;
  estado: EstadoInscripcion;
  creadoEn: string;
};

export type DatosTorneo = {
  id: string | null;
  categoriaId: string;
  nombre: string;
  nivel: NivelTorneo;
  /** Fecha y hora locales del local, en formato de los inputs (YYYY-MM-DD y HH:MM). */
  inicioFecha: string;
  inicioHora: string;
  finFecha: string;
  finHora: string;
  cierreFecha: string;
  cierreHora: string;
  cupos: number;
  /** Importe en la moneda del local, en unidades enteras; vacío = sin costo. */
  precio: string;
  bases: string;
};

const MENSAJES_TORNEO: Record<string, string> = {
  nombre_invalido: 'El nombre del torneo tiene entre 3 y 80 caracteres.',
  nivel_invalido: 'Elegí un nivel de la lista.',
  fechas_invalidas: 'Revisá las fechas: el torneo termina después de empezar y las inscripciones cierran antes del inicio.',
  cupos_invalidos: 'Los cupos van de 2 a 128 equipos.',
  precio_invalido: 'El precio no puede ser negativo.',
  bases_muy_largas: 'Las bases pueden tener hasta 4.000 caracteres.',
  categoria_invalida: 'Ese deporte ya no está disponible. Elegí otro.',
  inicio_pasado: 'El torneo tiene que empezar en el futuro.',
  torneo_no_editable: 'Con las inscripciones abiertas o cerradas ya no se edita. Despublicalo para cambiar los datos.',
  cupos_menores_a_inscriptos: 'Ya hay más equipos inscriptos que esos cupos. Rechazá inscripciones o subí los cupos.',
  transicion_invalida: 'El torneo cambió de estado. Recargá la lista.',
  inscripcion_no_pendiente: 'Esa inscripción ya fue respondida. Recargá la lista.',
  estado_invalido: 'La respuesta no es válida.',
  inscripcion_no_cancelable: 'Esa inscripción ya estaba cancelada. Recargá la lista.',
  torneo_no_cancelable: 'El torneo ya terminó: no se pueden cancelar inscripciones.',
};

function aErrorTorneo(e: unknown): ErrorPanel {
  const mensaje = typeof (e as { message?: unknown })?.message === 'string' ? (e as { message: string }).message.trim() : '';
  const propio = MENSAJES_TORNEO[mensaje];
  if (propio) return new ErrorPanel(propio, mensaje === 'transicion_invalida' || mensaje === 'inscripcion_no_pendiente' || mensaje === 'inscripcion_no_cancelable' || mensaje === 'torneo_no_editable' ? 'conflicto' : 'validacion');
  return aErrorPanel(e);
}

/** Deportes activos de la plataforma. Lectura pública. */
export async function listarDeportes(): Promise<Array<{ id: string; nombre: string }>> {
  const { data, error } = await supabase.from('categories').select('id, nombre').eq('activa', true).order('nombre');
  if (error) throw aErrorPanel(error);
  return data ?? [];
}

/** Torneos del local en todos los estados, con inscriptos pendientes y confirmados. Sólo el equipo del local. */
export async function listarTorneosDelLocal(ficha: FichaLocal): Promise<TorneoPanel[]> {
  const { data, error } = await supabase.rpc('listar_torneos_local', { p_venue_id: ficha.id });
  if (error) throw aErrorTorneo(error);
  return (data ?? []).map((t) => ({
    id: t.id,
    nombre: t.nombre,
    categoriaId: t.category_id,
    deporte: t.deporte,
    nivel: t.nivel as NivelTorneo,
    inicio: t.inicio,
    fin: t.fin,
    cierreInscripcion: t.cierre_inscripcion,
    cupos: Number(t.cupos),
    precioCentavos: t.precio_inscripcion_centavos === null ? null : Number(t.precio_inscripcion_centavos),
    bases: t.bases,
    estado: t.estado as EstadoTorneo,
    pendientes: Number(t.pendientes),
    confirmadas: Number(t.confirmadas),
  }));
}

const MINUTOS = (hora: string): number | null => {
  const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(hora);
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
};

/** Instante a partir de fecha y hora locales del local (YYYY-MM-DD, HH:MM). Null si alguna no es válida. */
export function instanteDelLocal(fecha: string, hora: string, zona: string): Date | null {
  const min = MINUTOS(hora);
  if (min === null || !/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return null;
  return instanteLocal(fecha, min, zona);
}

/** Crea o actualiza un torneo. Las fechas se interpretan en la zona horaria del local; el precio vacío es "sin costo". */
export async function guardarTorneo(ficha: FichaLocal, d: DatosTorneo): Promise<TorneoPanel['id']> {
  const inicio = instanteDelLocal(d.inicioFecha, d.inicioHora, ficha.zonaHoraria);
  const fin = instanteDelLocal(d.finFecha, d.finHora, ficha.zonaHoraria);
  const cierre = instanteDelLocal(d.cierreFecha, d.cierreHora, ficha.zonaHoraria);
  if (!inicio || !fin || !cierre) throw new ErrorPanel('Completá las fechas y las horas del torneo.', 'validacion');
  const texto = d.precio.trim();
  let precioCentavos: number | null = null;
  if (texto !== '') {
    if (!/^\d{1,9}$/.test(texto)) throw new ErrorPanel('El precio se escribe en números enteros, sin puntos ni signos.', 'validacion');
    precioCentavos = Number(texto) * 100;
  }
  const { data, error } = await supabase.rpc('guardar_torneo', {
    p_id: d.id as string,
    p_venue_id: ficha.id,
    p_category_id: d.categoriaId,
    p_nombre: d.nombre,
    p_nivel: d.nivel,
    p_inicio: inicio.toISOString(),
    p_fin: fin.toISOString(),
    p_cierre_inscripcion: cierre.toISOString(),
    p_cupos: d.cupos,
    p_precio_centavos: precioCentavos as number,
    p_bases: d.bases,
  });
  if (error) throw aErrorTorneo(error);
  return data.id;
}

export type DestinoTorneo = 'publicado' | 'inscripciones_abiertas' | 'cerrado' | 'en_curso' | 'finalizado' | 'pausado';

/** Cambia el estado. Con la moderación activa, publicar un borrador lo deja "en revisión" hasta que la plataforma lo apruebe. */
export async function cambiarEstadoTorneo(torneoId: string, estado: DestinoTorneo): Promise<EstadoTorneo> {
  const { data, error } = await supabase.rpc('cambiar_estado_torneo', { p_torneo_id: torneoId, p_estado: estado });
  if (error) throw aErrorTorneo(error);
  return data.estado as EstadoTorneo;
}

/** Equipos inscriptos con su WhatsApp. Sólo el equipo del local. */
export async function listarInscriptos(torneoId: string): Promise<InscriptoPanel[]> {
  const { data, error } = await supabase.rpc('listar_inscriptos', { p_torneo_id: torneoId });
  if (error) throw aErrorTorneo(error);
  return (data ?? []).map((i) => ({ id: i.id, equipo: i.equipo_nombre, whatsapp: i.contacto_whatsapp, estado: i.estado as EstadoInscripcion, creadoEn: i.creado_en }));
}

/** Confirma o rechaza una inscripción pendiente. Rechazar la cancela y libera el cupo. */
export async function responderInscripcion(inscripcionId: string, estado: 'confirmada' | 'cancelada'): Promise<void> {
  const { error } = await supabase.rpc('responder_inscripcion', { p_inscripcion_id: inscripcionId, p_estado: estado });
  if (error) throw aErrorTorneo(error);
}

/** Cancela una inscripción pendiente o confirmada (el local, desde el panel). Libera el cupo en el servidor. */
export async function cancelarInscripcion(inscripcionId: string): Promise<void> {
  const { error } = await supabase.rpc('cancelar_inscripcion', { p_inscripcion_id: inscripcionId });
  if (error) throw aErrorTorneo(error);
}
