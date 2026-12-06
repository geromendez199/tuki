// Capa de servicios del panel del local, sobre Supabase.
// Lecturas: tablas con RLS (solo el equipo del local o la administración ven sus filas).
// Escrituras: siempre por RPC security definer; el servidor valida permisos, solapamientos, estados y saldos.
// Solo se usa en el navegador: necesita la sesión de la persona.
import { supabase } from '@tuki/core/src/backend/cliente';
import { fechaDeInstante, horaLocal, minutosLocales } from '@/lib/publico';
import type { Moneda } from '@/lib/ciudad';
import type {
  CodigoErrorPanel,
  EstadoTurno,
  FichaLocal,
  HorarioLibre,
  Local,
  MedioCobro,
  Movimiento,
  NuevoMovimiento,
  NuevoTurno,
  TipoMovimiento,
  Turno,
} from '@/types/panel';
import { ErrorPanel } from '@/types/panel';

// ---- Errores ----

// Las RPC devuelven un código de negocio en el mensaje. Acá se traduce a un texto para la persona.
const MENSAJES: Record<string, { texto: string; codigo: CodigoErrorPanel }> = {
  turno_ocupado: { texto: 'Esa cancha ya tiene un turno a esa hora.', codigo: 'conflicto' },
  recurso_no_disponible: { texto: 'Esa cancha no está disponible.', codigo: 'no_encontrado' },
  contacto_requerido: { texto: 'Falta un teléfono de contacto.', codigo: 'validacion' },
  reserva_no_encontrada: { texto: 'Ese turno ya no existe.', codigo: 'no_encontrado' },
  sin_permiso: { texto: 'No tenés permiso para hacer esto en este local.', codigo: 'permiso' },
  transicion_invalida: { texto: 'El turno cambió de estado. Actualizá y probá de nuevo.', codigo: 'conflicto' },
  turno_no_terminado: { texto: 'El turno todavía no terminó.', codigo: 'validacion' },
  turno_no_comenzado: { texto: 'El turno todavía no empezó.', codigo: 'validacion' },
  estado_no_valido: { texto: 'Ese turno ya no espera una seña.', codigo: 'conflicto' },
  reserva_vencida: { texto: 'El tiempo para cobrar la seña venció y el turno se liberó.', codigo: 'conflicto' },
  hold_vencido: { texto: 'La reserva venció antes de confirmarse. Cargala de nuevo.', codigo: 'conflicto' },
  estado_no_cobrable: { texto: 'Solo se cobra el saldo de un turno confirmado o completado.', codigo: 'validacion' },
  supera_saldo: { texto: 'El monto supera el saldo que queda por cobrar de ese turno.', codigo: 'validacion' },
};

type ErrorServidor = { code?: string; message?: string; name?: string; status?: number };

function aErrorPanel(e: unknown): ErrorPanel {
  if (e instanceof ErrorPanel) return e;
  const err = (e ?? {}) as ErrorServidor;
  const mensaje = typeof err.message === 'string' ? err.message : '';
  const conocido = MENSAJES[mensaje.trim()];
  if (conocido) return new ErrorPanel(conocido.texto, conocido.codigo);
  if (/failed to fetch|networkerror|load failed|fetch failed|timeout/i.test(mensaje) || err.name === 'AuthRetryableFetchError') {
    return new ErrorPanel('Sin conexión. Revisá tu internet y probá de nuevo.', 'red');
  }
  if (err.code === 'PGRST301' || err.code === 'PGRST303' || err.code === '28000' || err.status === 401) {
    return new ErrorPanel('Tu sesión venció. Volvé a ingresar.', 'sesion');
  }
  if (err.code === '42501') return new ErrorPanel('No tenés permiso para hacer esto en este local.', 'permiso');
  if (err.code === '23P01') return new ErrorPanel('Esa cancha ya tiene un turno a esa hora.', 'conflicto');
  if (err.code === 'P0001' || err.code === '23514' || err.code === '22023') {
    return new ErrorPanel('El servidor rechazó los datos. Revisalos y probá de nuevo.', 'validacion');
  }
  return new ErrorPanel('Algo falló de nuestro lado. Probá de nuevo en unos segundos.', 'servidor');
}

// ---- Fechas en la zona del local ----

const aUtc = (ymd: string) => {
  const [a, m, d] = ymd.split('-').map(Number);
  return Date.UTC(a ?? 1970, (m ?? 1) - 1, d ?? 1);
};

/** Instante en que empieza el día `fecha` (YYYY-MM-DD) en la zona indicada. */
function inicioDelDia(fecha: string, zona: string): Date {
  let t = aUtc(fecha);
  // Dos pasadas: la segunda corrige el caso en que el desfase cambia ese mismo día.
  for (let i = 0; i < 2; i += 1) {
    const d = new Date(t);
    const dias = Math.round((aUtc(fechaDeInstante(d, zona)) - aUtc(fecha)) / 86_400_000);
    t -= (dias * 1440 + minutosLocales(d, zona)) * 60_000;
  }
  return new Date(t);
}

/** Suma días a una fecha YYYY-MM-DD. */
export function sumarDias(fecha: string, dias: number): string {
  return new Date(aUtc(fecha) + dias * 86_400_000).toISOString().slice(0, 10);
}

function limitesDelDia(fecha: string, zona: string): { desde: string; hasta: string } {
  return { desde: inicioDelDia(fecha, zona).toISOString(), hasta: inicioDelDia(sumarDias(fecha, 1), zona).toISOString() };
}

// ---- Sesión y local ----

export async function haySesion(): Promise<boolean> {
  const { data, error } = await supabase.auth.getSession();
  if (error) throw aErrorPanel(error);
  return Boolean(data.session);
}

export async function cerrarSesion(): Promise<void> {
  const { error } = await supabase.auth.signOut();
  if (error) throw aErrorPanel(error);
}

/** Locales que la persona puede operar (equipo del local o administración de la plataforma). */
export async function listarLocales(): Promise<Local[]> {
  const { data, error } = await supabase.rpc('mis_locales');
  if (error) throw aErrorPanel(error);
  return (data ?? []).map((l) => ({ id: l.venue_id, nombre: l.nombre, rol: l.rol }));
}

export async function obtenerFicha(venueId: string): Promise<FichaLocal> {
  const [local, canchas] = await Promise.all([
    supabase.from('venues').select('id, nombre, zona_horaria, sena_porcentaje, cancelacion_horas, cities(moneda)').eq('id', venueId).single(),
    supabase.from('resources').select('id, nombre').eq('venue_id', venueId).eq('activo', true).order('orden').order('nombre'),
  ]);
  if (local.error) throw aErrorPanel(local.error);
  if (canchas.error) throw aErrorPanel(canchas.error);
  const ciudad = local.data.cities as unknown as { moneda: string } | null;
  return {
    id: local.data.id,
    nombre: local.data.nombre,
    zonaHoraria: local.data.zona_horaria,
    moneda: (ciudad?.moneda === 'EUR' ? 'EUR' : 'ARS') satisfies Moneda,
    senaPorcentaje: local.data.sena_porcentaje,
    cancelacionHoras: local.data.cancelacion_horas,
    canchas: (canchas.data ?? []).map((c) => ({ id: c.id, nombre: c.nombre })),
  };
}

// ---- Turnos ----

const ESTADO_DESDE_BASE: Record<string, EstadoTurno> = {
  hold: 'reservando',
  pending_payment: 'pendiente',
  confirmed: 'confirmado',
  completed: 'completado',
  cancelled: 'cancelado',
  no_show: 'ausente',
};

const ESTADO_A_BASE = {
  confirmado: 'confirmed',
  completado: 'completed',
  cancelado: 'cancelled',
  ausente: 'no_show',
} as const satisfies Partial<Record<EstadoTurno, string>>;

export type EstadoDestino = keyof typeof ESTADO_A_BASE;

const COLUMNAS_TURNO =
  'id, codigo, resource_id, contacto_nombre, contacto_telefono, inicia_en, termina_en, estado, monto_total_centavos, monto_sena_centavos, sena_cobrada_en, resources(nombre)';

type FilaTurno = {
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
  resources: { nombre: string } | null;
};

function aTurno(f: FilaTurno, zona: string, cancha?: string): Turno {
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
export async function listarHorarios(ficha: FichaLocal, canchaId: string, fecha: string): Promise<HorarioLibre[]> {
  const { data, error } = await supabase.rpc('disponibilidad', { p_resource_id: canchaId, p_fecha: fecha });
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
 * Si el local pide seña el turno nace "esperando seña" (15 minutos); con `confirmar` se confirma en el acto.
 */
export async function crearTurno(ficha: FichaLocal, datos: NuevoTurno): Promise<Turno> {
  const nombre = datos.cliente.trim();
  if (nombre.length < 2) throw new ErrorPanel('Escribí el nombre de quien reserva.', 'validacion');
  const { data, error } = await supabase.rpc('crear_reserva', {
    p_resource_id: datos.canchaId,
    p_inicia_en: datos.iniciaEn,
    p_nombre: nombre,
    p_telefono: datos.telefono.trim() || undefined,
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

// ---- Caja ----

type FilaMovimiento = {
  id: string;
  tipo: string;
  concepto: string;
  monto_centavos: number;
  metodo_pago: string;
  creado_en: string;
  booking_id: string | null;
  bookings?: { contacto_nombre: string | null } | null;
};

function aMovimiento(f: FilaMovimiento, zona: string, cliente?: string | null): Movimiento {
  return {
    id: f.id,
    hora: horaLocal(new Date(f.creado_en), zona),
    tipo: f.tipo as TipoMovimiento,
    concepto: f.concepto,
    cliente: f.bookings?.contacto_nombre?.trim() || cliente || null,
    medio: f.metodo_pago as MedioCobro,
    montoCentavos: Number(f.monto_centavos),
    turnoId: f.booking_id,
  };
}

/** Movimientos de caja registrados en un día, del más nuevo al más viejo. */
export async function listarMovimientos(ficha: FichaLocal, fecha: string): Promise<Movimiento[]> {
  const { desde, hasta } = limitesDelDia(fecha, ficha.zonaHoraria);
  const { data, error } = await supabase
    .from('pos_transactions')
    .select('id, tipo, concepto, monto_centavos, metodo_pago, creado_en, booking_id, bookings(contacto_nombre)')
    .eq('venue_id', ficha.id)
    .gte('creado_en', desde)
    .lt('creado_en', hasta)
    .order('creado_en', { ascending: false });
  if (error) throw aErrorPanel(error);
  return ((data ?? []) as unknown as FilaMovimiento[]).map((f) => aMovimiento(f, ficha.zonaHoraria));
}

/** Registra un cobro de saldo (validado contra el saldo del turno) o una venta sin turno. */
export async function registrarMovimiento(ficha: FichaLocal, datos: NuevoMovimiento, cliente?: string | null): Promise<Movimiento> {
  if (!Number.isInteger(datos.montoCentavos) || datos.montoCentavos <= 0) {
    throw new ErrorPanel('El monto tiene que ser mayor a cero.', 'validacion');
  }
  if (datos.tipo === 'cobro_saldo' && !datos.turnoId) throw new ErrorPanel('Elegí el turno que se está cobrando.', 'validacion');
  if (!datos.concepto.trim()) throw new ErrorPanel('Escribí el concepto.', 'validacion');
  const { data, error } = await supabase.rpc('registrar_movimiento_caja', {
    p_venue_id: ficha.id,
    p_tipo: datos.tipo,
    p_monto_centavos: datos.montoCentavos,
    p_metodo: datos.medio,
    p_concepto: datos.concepto.trim(),
    p_booking_id: datos.turnoId,
  });
  if (error) throw aErrorPanel(error);
  return aMovimiento(data as unknown as FilaMovimiento, ficha.zonaHoraria, cliente);
}
