// Capa de servicios del panel del local: ver ./base.ts para el contrato general (RLS, RPC security definer, solo navegador).
import { normalizarTelefono } from '@tuki/core/src/domain/telefono';
import { supabase } from '@tuki/core/src/backend/cliente';
import { fechaDeInstante, horaLocal, minutosLocales } from '@/lib/publico';
import { EstadoTurno, FichaLocal, HorarioLibre, MedioCobro, NuevoTurno, Turno, TurnoFijo, Bloqueo, ErrorPanel } from '@/types/panel';
import { aErrorPanel, aUtc, limitesDelDia } from './base';
import { sinValor } from './caja';

// ---- Turnos ----

export const ESTADO_DESDE_BASE: Record<string, EstadoTurno> = {
  hold: 'reservando',
  pending_payment: 'pendiente',
  confirmed: 'confirmado',
  completed: 'completado',
  cancelled: 'cancelado',
  no_show: 'ausente',
};

export const ESTADO_A_BASE = {
  confirmado: 'confirmed',
  completado: 'completed',
  cancelado: 'cancelled',
  ausente: 'no_show',
} as const satisfies Partial<Record<EstadoTurno, string>>;

export type EstadoDestino = keyof typeof ESTADO_A_BASE;

export const COLUMNAS_TURNO =
  'id, codigo, resource_id, contacto_nombre, contacto_telefono, inicia_en, termina_en, estado, monto_total_centavos, monto_sena_centavos, sena_cobrada_en, recurring_booking_id, notas, resources(nombre)';

export type FilaTurno = {
  id: string;
  codigo: string;
  resource_id: string;
  contacto_nombre: string | null;
  contacto_telefono: string | null;
  inicia_en: string;
  termina_en: string;
  estado: string;
  monto_total_centavos: number;
  monto_sena_centavos: number;
  sena_cobrada_en: string | null;
  recurring_booking_id: string | null;
  notas: string | null;
  resources: { nombre: string } | null;
};

export function aTurno(f: FilaTurno, zona: string, cancha?: string): Turno {
  return {
    id: f.id,
    codigo: f.codigo,
    canchaId: f.resource_id,
    cancha: f.resources?.nombre ?? cancha ?? 'Cancha',
    iniciaEn: f.inicia_en,
    terminaEn: f.termina_en,
    hora: horaLocal(new Date(f.inicia_en), zona),
    cliente: f.contacto_nombre?.trim() || 'Sin nombre',
    telefono: f.contacto_telefono,
    estado: ESTADO_DESDE_BASE[f.estado] ?? 'pendiente',
    totalCentavos: Number(f.monto_total_centavos),
    senaCentavos: Number(f.monto_sena_centavos),
    senaCobrada: f.sena_cobrada_en !== null,
    notas: f.notas,
    recurringId: f.recurring_booking_id,
  };
}

/** Turnos del local para un día (YYYY-MM-DD en la zona del local), ordenados por hora y cancha. */
export async function listarTurnos(ficha: FichaLocal, fecha: string): Promise<Turno[]> {
  const { desde, hasta } = limitesDelDia(fecha, ficha.zonaHoraria);
  const { data, error } = await supabase
    .from('bookings')
    .select(COLUMNAS_TURNO)
    .eq('venue_id', ficha.id)
    .gte('inicia_en', desde)
    .lt('inicia_en', hasta)
    .neq('estado', 'hold')
    .order('inicia_en');
  if (error) throw aErrorPanel(error);
  return ((data ?? []) as unknown as FilaTurno[])
    .map((f) => aTurno(f, ficha.zonaHoraria))
    .sort((a, b) => a.iniciaEn.localeCompare(b.iniciaEn) || a.cancha.localeCompare(b.cancha));
}

/** Horarios de una cancha para un día, con su precio. La disponibilidad la calcula el servidor. */
export async function listarHorarios(ficha: FichaLocal, canchaId: string, fecha: string, duracionMinutos?: number): Promise<HorarioLibre[]> {
  const { data, error } = await supabase.rpc('disponibilidad', {
    p_resource_id: canchaId,
    p_fecha: fecha,
    p_duracion_minutos: duracionMinutos,
  });
  if (error) throw aErrorPanel(error);
  return (data ?? []).map((s) => ({
    iniciaEn: new Date(s.turno_inicia_en).toISOString(),
    hora: horaLocal(new Date(s.turno_inicia_en), ficha.zonaHoraria),
    precioCentavos: Number(s.precio_centavos),
    disponible: s.disponible,
  }));
}

/**
 * Carga un turno a nombre de un cliente. El servidor calcula precio y seña y rechaza el solapamiento.
 * Si el local pide seña el turno nace "esperando seña" (60 minutos); con `confirmar` se confirma en el acto.
 */
export async function crearTurno(ficha: FichaLocal, datos: NuevoTurno): Promise<Turno> {
  const nombre = datos.cliente.trim();
  if (nombre.length < 2) throw new ErrorPanel('Escribí el nombre de quien reserva.', 'validacion');
  const telefono = datos.telefono.trim() ? normalizarTelefono(datos.telefono) : '';
  if (telefono === null) throw new ErrorPanel('El teléfono tiene que llevar código de área y de 8 a 15 números, por ejemplo +54 9 3492 44-5555.', 'validacion');
  const { data, error } = await supabase.rpc('crear_reserva', {
    p_resource_id: sinValor<string>(datos.canchaId),
    p_inicia_en: datos.iniciaEn,
    p_nombre: nombre,
    p_telefono: telefono || undefined,
    p_duracion_minutos: datos.duracionMinutos,
  });
  if (error) throw aErrorPanel(error);
  let fila = data as unknown as FilaTurno;
  if (datos.confirmar && fila.estado === 'pending_payment') {
    const confirmado = await supabase.rpc('cambiar_estado_reserva', { p_booking_id: fila.id, p_estado: 'confirmed' });
    if (confirmado.error) {
      throw new ErrorPanel('El turno se cargó pero quedó esperando seña: no pudimos confirmarlo. Confirmalo desde la lista.', 'conflicto');
    }
    fila = confirmado.data as unknown as FilaTurno;
  }
  const cancha = ficha.canchas.find((c) => c.id === fila.resource_id)?.nombre;
  return aTurno({ ...fila, resources: null }, ficha.zonaHoraria, cancha);
}

export async function cambiarEstadoTurno(ficha: FichaLocal, turno: Turno, estado: EstadoDestino): Promise<Turno> {
  const { data, error } = await supabase.rpc('cambiar_estado_reserva', {
    p_booking_id: turno.id,
    p_estado: ESTADO_A_BASE[estado],
    p_motivo: estado === 'cancelado' ? 'Cancelado por el local' : undefined,
  });
  if (error) throw aErrorPanel(error);
  return aTurno({ ...(data as unknown as FilaTurno), resources: null }, ficha.zonaHoraria, turno.cancha);
}

/** Registra el cobro de la seña. El monto lo fija el servidor; el turno pasa a confirmado. */
export async function registrarSena(ficha: FichaLocal, turno: Turno, medio: MedioCobro): Promise<Turno> {
  const { data, error } = await supabase.rpc('registrar_sena', { p_booking_id: turno.id, p_metodo: medio });
  if (error) throw aErrorPanel(error);
  return aTurno({ ...(data as unknown as FilaTurno), resources: null }, ficha.zonaHoraria, turno.cancha);
}


// ---- Turnos fijos (abonos semanales) ----
// Las escrituras van por RPC security definer: el servidor valida permisos, solapamientos, seña y plazos.
// La lectura usa RLS: el personal del local ve sus turnos fijos y sus ocurrencias.

export const COLUMNAS_FIJO =
  'id, resource_id, dia_semana, inicio_min, fin_min, nombre_cliente, telefono, fecha_inicio, fecha_fin, estado, notas, resources(nombre)';

export type FilaFijo = {
  id: string;
  resource_id: string;
  dia_semana: number;
  inicio_min: number;
  fin_min: number;
  nombre_cliente: string;
  telefono: string;
  fecha_inicio: string;
  fecha_fin: string | null;
  estado: string;
  notas: string | null;
  resources: { nombre: string } | null;
};

/** Turnos fijos del local (activos y pausados), por día y hora, con sus semanas que quedan reservadas. */
export async function listarTurnosFijos(ficha: FichaLocal): Promise<TurnoFijo[]> {
  const { data, error } = await supabase
    .from('recurring_bookings')
    .select(COLUMNAS_FIJO)
    .eq('venue_id', ficha.id)
    .neq('estado', 'cancelada')
    .order('dia_semana')
    .order('inicio_min');
  if (error) throw aErrorPanel(error);
  const filas = (data ?? []) as unknown as FilaFijo[];
  if (filas.length === 0) return [];

  const { data: futuras, error: errorFuturas } = await supabase
    .from('bookings')
    .select('recurring_booking_id, inicia_en')
    .in('recurring_booking_id', filas.map((f) => f.id))
    .in('estado', ['pending_payment', 'confirmed'])
    .gte('inicia_en', new Date().toISOString())
    .order('inicia_en');
  if (errorFuturas) throw aErrorPanel(errorFuturas);

  const conteo = new Map<string, { n: number; ultimo: string }>();
  for (const b of (futuras ?? []) as { recurring_booking_id: string; inicia_en: string }[]) {
    const previo = conteo.get(b.recurring_booking_id);
    conteo.set(b.recurring_booking_id, { n: (previo?.n ?? 0) + 1, ultimo: b.inicia_en });
  }

  return filas.map((f) => {
    const c = conteo.get(f.id);
    return {
      id: f.id,
      canchaId: f.resource_id,
      cancha: f.resources?.nombre ?? ficha.canchas.find((k) => k.id === f.resource_id)?.nombre ?? 'Cancha',
      diaSemana: f.dia_semana,
      inicioMin: f.inicio_min,
      finMin: f.fin_min,
      cliente: f.nombre_cliente,
      telefono: f.telefono,
      fechaInicio: f.fecha_inicio,
      fechaFin: f.fecha_fin,
      estado: f.estado === 'pausada' ? 'pausada' : 'activa',
      notas: f.notas,
      semanasRestantes: c?.n ?? 0,
      ultimoTurno: c ? fechaDeInstante(new Date(c.ultimo), ficha.zonaHoraria) : null,
    };
  });
}

/** Día de la semana (0 = domingo) de una fecha YYYY-MM-DD, sin depender de la zona del navegador. */
export function diaDeLaSemana(ymd: string): number {
  const [a, m, d] = ymd.split('-').map(Number);
  return new Date(Date.UTC(a ?? 1970, (m ?? 1) - 1, d ?? 1)).getUTCDay();
}

export type DatosTurnoFijo = {
  canchaId: string;
  /** Fecha YYYY-MM-DD del primer turno. Define el día de la semana del abono. */
  fecha: string;
  /** Inicio en la zona del local. */
  iniciaEn: string;
  cliente: string;
  telefono: string;
  semanas: SemanasAbono;
};

export const SEMANAS_ABONO = [8, 12, 26] as const;
export type SemanasAbono = (typeof SEMANAS_ABONO)[number];

/** Crea un turno fijo: genera una ocurrencia por semana y rechaza el turno si alguna se pisa. */
export async function crearTurnoFijo(ficha: FichaLocal, d: DatosTurnoFijo): Promise<{ turnosCreados: number }> {
  const nombre = d.cliente.trim();
  if (nombre.length < 2) throw new ErrorPanel('Escribí el nombre de quien reserva.', 'validacion');
  if (d.telefono.trim() === '') throw new ErrorPanel('Para un turno fijo hace falta un teléfono de contacto.', 'validacion');
  const telefono = normalizarTelefono(d.telefono);
  if (telefono === null) throw new ErrorPanel('El teléfono tiene que llevar código de área y de 8 a 15 números, por ejemplo +54 9 3492 44-5555.', 'validacion');
  const { data, error } = await supabase.rpc('crear_reserva_recurrente', {
    p_resource_id: d.canchaId,
    p_dia_semana: diaDeLaSemana(d.fecha),
    p_inicio_min: minutosLocales(new Date(d.iniciaEn), ficha.zonaHoraria),
    p_nombre: nombre,
    p_telefono: telefono,
    p_semanas: d.semanas,
    p_fecha_inicio: d.fecha,
  });
  if (error) throw aErrorPanel(error);
  return { turnosCreados: Number((data as { turnos_creados?: number } | null)?.turnos_creados ?? 0) };
}

/** Convierte un turno suelto en turno fijo, tomando su día y hora. Devuelve el id del turno fijo. */
export async function convertirEnTurnoFijo(bookingId: string, semanas: SemanasAbono): Promise<string> {
  const { data, error } = await supabase.rpc('convertir_reserva_en_turno_fijo', { p_booking_id: bookingId, p_semanas: semanas });
  if (error) throw aErrorPanel(error);
  const id = (data as { turno_fijo_id?: string } | null)?.turno_fijo_id;
  if (!id) throw new ErrorPanel('No pudimos convertir el turno. Probá de nuevo.', 'servidor');
  return id;
}

/** Libera solo esa fecha del abono: el turno se cancela y el resto de las semanas sigue igual. */
export async function liberarFechaTurnoFijo(bookingId: string): Promise<void> {
  const { error } = await supabase.rpc('liberar_fecha_turno_fijo', { p_booking_id: bookingId });
  if (error) throw aErrorPanel(error);
}

export async function extenderTurnoFijo(recurrenteId: string, semanas: SemanasAbono): Promise<number> {
  const { data, error } = await supabase.rpc('extender_turno_fijo', { p_recurrente_id: recurrenteId, p_semanas: semanas });
  if (error) throw aErrorPanel(error);
  return Number((data as { turnos_creados?: number } | null)?.turnos_creados ?? 0);
}

export async function pausarTurnoFijo(recurrenteId: string): Promise<void> {
  const { error } = await supabase.rpc('pausar_turno_fijo', { p_recurrente_id: recurrenteId });
  if (error) throw aErrorPanel(error);
}

export async function reactivarTurnoFijo(recurrenteId: string, semanas: SemanasAbono): Promise<number> {
  const { data, error } = await supabase.rpc('reactivar_turno_fijo', { p_recurrente_id: recurrenteId, p_semanas: semanas });
  if (error) throw aErrorPanel(error);
  return Number((data as { turnos_creados?: number } | null)?.turnos_creados ?? 0);
}

/** Cambia nombre, teléfono y notas del abono y de sus ocurrencias futuras. */
export async function actualizarTurnoFijo(recurrenteId: string, d: { cliente: string; telefono: string; notas: string }): Promise<void> {
  const { error } = await supabase.rpc('actualizar_turno_fijo', {
    p_recurrente_id: recurrenteId,
    p_nombre: d.cliente.trim(),
    p_telefono: d.telefono.trim(),
    p_notas: d.notas.trim(),
  });
  if (error) throw aErrorPanel(error);
}

/** Da de baja el abono: cancela las ocurrencias futuras. Las pasadas quedan como historial. */
export async function darDeBajaTurnoFijo(recurrenteId: string): Promise<void> {
  const { error } = await supabase.rpc('cancelar_reserva_recurrente', { p_recurrente_id: recurrenteId });
  if (error) throw aErrorPanel(error);
}



// ---- Bloqueos de cancha ----

export const MOTIVOS_BLOQUEO = [
  { valor: 'lluvia', texto: 'Lluvia' },
  { valor: 'mantenimiento', texto: 'Mantenimiento' },
  { valor: 'torneo', texto: 'Torneo' },
  { valor: 'cierre_temporal', texto: 'Cierre temporal' },
  { valor: 'otro', texto: 'Otro' },
] as const;

export type MotivoBloqueo = (typeof MOTIVOS_BLOQUEO)[number]['valor'];

export type NuevoBloqueo = {
  /** Cancha puntual, o null para todo el local. */
  canchaId: string | null;
  motivo: MotivoBloqueo;
  detalle: string;
  fecha: string;
  /** Minutos desde medianoche en la zona del local: 0..1440. */
  desdeMin: number;
  hastaMin: number;
};

export type ResultadoBloqueo = {
  /** Turnos activos que quedaron dentro del bloqueo. El bloqueo no los cancela. */
  reservasAfectadas: number;
};

/** Instante real de un horario local (minutos desde medianoche), correcto también en días con cambio de hora. */
export function instanteLocal(fecha: string, minutos: number, zona: string): Date {
  let t = aUtc(fecha) + minutos * 60_000;
  for (let i = 0; i < 2; i += 1) {
    const d = new Date(t);
    const dias = Math.round((aUtc(fechaDeInstante(d, zona)) - aUtc(fecha)) / 86_400_000);
    t -= (dias * 1440 + minutosLocales(d, zona) - minutos) * 60_000;
  }
  return new Date(t);
}

/** Bloqueos que se superponen con el día (YYYY-MM-DD) en la zona del local. */
export async function listarBloqueos(ficha: FichaLocal, fecha: string): Promise<Bloqueo[]> {
  const { desde, hasta } = limitesDelDia(fecha, ficha.zonaHoraria);
  const { data, error } = await supabase
    .from('venue_blocks')
    .select('id, resource_id, motivo, detalle, inicia_en, termina_en')
    .eq('venue_id', ficha.id)
    .lt('inicia_en', hasta)
    .gt('termina_en', desde)
    .order('inicia_en');
  if (error) throw aErrorPanel(error);
  const nombres = new Map(ficha.canchas.map((c) => [c.id, c.nombre]));
  return (data ?? []).map((f) => {
    const inicio = new Date(f.inicia_en);
    const fin = new Date(f.termina_en);
    return {
      id: f.id,
      canchaId: f.resource_id,
      cancha: f.resource_id ? (nombres.get(f.resource_id) ?? 'Cancha') : 'Todo el local',
      motivo: f.motivo,
      detalle: f.detalle,
      iniciaEn: inicio.toISOString(),
      terminaEn: fin.toISOString(),
      hora: horaLocal(inicio, ficha.zonaHoraria),
      horaFin: horaLocal(fin, ficha.zonaHoraria),
    };
  });
}

export function validarBloqueo(datos: NuevoBloqueo): string {
  if (!Number.isInteger(datos.desdeMin) || !Number.isInteger(datos.hastaMin) || datos.desdeMin < 0 || datos.hastaMin > 1440 || datos.hastaMin <= datos.desdeMin) {
    return 'Revisá el horario: la hora de fin tiene que ser posterior a la de inicio.';
  }
  const detalle = datos.detalle.trim();
  if (detalle.length > 300) return 'El detalle no puede tener más de 300 caracteres.';
  return '';
}

/**
 * Bloquea una cancha o todo el local en un rango horario. Los turnos ya reservados en ese rango
 * no se cancelan: se devuelven en `reservasAfectadas` para que el equipo los revise.
 */
export async function crearBloqueo(ficha: FichaLocal, datos: NuevoBloqueo): Promise<ResultadoBloqueo> {
  const error = validarBloqueo(datos);
  if (error) throw new ErrorPanel(error, 'validacion');
  const { data, error: errorRpc } = await supabase.rpc('crear_bloqueo', {
    p_venue_id: ficha.id,
    p_resource_id: sinValor<string>(datos.canchaId),
    p_motivo: datos.motivo,
    p_detalle: datos.detalle.trim(),
    p_inicia_en: instanteLocal(datos.fecha, datos.desdeMin, ficha.zonaHoraria).toISOString(),
    p_termina_en: instanteLocal(datos.fecha, datos.hastaMin, ficha.zonaHoraria).toISOString(),
  });
  if (errorRpc) throw aErrorPanel(errorRpc);
  const r = data as unknown as { bloqueo_id: string; reservas_afectadas: unknown[] | null };
  return { reservasAfectadas: Array.isArray(r.reservas_afectadas) ? r.reservas_afectadas.length : 0 };
}

/**
 * Bloquea todas las canchas descubiertas (techada = false) con un único motivo y rango.
 * Son una llamada por cancha: si una falla, las anteriores quedan guardadas y el error lo dice.
 */
export async function crearBloqueoDescubiertas(ficha: FichaLocal, datos: Omit<NuevoBloqueo, 'canchaId'>): Promise<ResultadoBloqueo & { canchas: number }> {
  const error = validarBloqueo({ ...datos, canchaId: null });
  if (error) throw new ErrorPanel(error, 'validacion');
  const { data, error: errorCanchas } = await supabase
    .from('resources')
    .select('id')
    .eq('venue_id', ficha.id)
    .eq('activo', true)
    .eq('techada', false);
  if (errorCanchas) throw aErrorPanel(errorCanchas);
  const ids = (data ?? []).map((c) => c.id);
  if (ids.length === 0) throw new ErrorPanel('No hay canchas descubiertas activas en este local.', 'validacion');
  let afectadas = 0;
  for (let i = 0; i < ids.length; i += 1) {
    try {
      const r = await crearBloqueo(ficha, { ...datos, canchaId: ids[i] ?? null });
      afectadas += r.reservasAfectadas;
    } catch (err) {
      const motivo = err instanceof ErrorPanel ? err.message : 'Algo falló de nuestro lado.';
      throw new ErrorPanel(`Se bloquearon ${i} de ${ids.length} canchas descubiertas. ${motivo}`, 'servidor');
    }
  }
  return { reservasAfectadas: afectadas, canchas: ids.length };
}

/** Levanta un bloqueo vigente. El servidor valida permisos, que siga activo y deja constancia en la auditoría. */
export async function levantarBloqueo(bloqueoId: string): Promise<void> {
  const { error } = await supabase.rpc('levantar_bloqueo', { p_bloqueo_id: bloqueoId });
  if (error) {
    if (error.message === 'bloqueo_no_activo') throw new ErrorPanel('Ese bloqueo ya terminó.', 'validacion');
    if (error.message === 'bloqueo_no_encontrado') throw new ErrorPanel('Ese bloqueo ya no existe. Recargá la agenda.', 'validacion');
    throw aErrorPanel(error);
  }
}
