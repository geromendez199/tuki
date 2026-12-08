// Capa de servicios del panel del local, sobre Supabase.
// Lecturas: tablas con RLS (solo el equipo del local o la administración ven sus filas).
// Escrituras: siempre por RPC security definer; el servidor valida permisos, solapamientos, estados y saldos.
// Solo se usa en el navegador: necesita la sesión de la persona.
import { supabase } from '@tuki/core/src/backend/cliente';
import { AMENITIES, fechaDeInstante, horaLocal, minutosLocales } from '@/lib/publico';
import type { Moneda } from '@/lib/ciudad';
import type {
  CanchaEditable,
  CategoriaOpcion,
  CodigoErrorPanel,
  EstadoLocal,
  FichaEditable,
  FotoLocal,
  EstadoTurno,
  FichaLocal,
  TramoHorario,
  HorarioLibre,
  Local,
  MedioCobro,
  Movimiento,
  NuevoMovimiento,
  NuevoTurno,
  NuevaTarifa,
  ProveedorCobro,
  CuentaCobro,
  Tarifa,
  TipoMovimiento,
  Turno,
  TurnoFijo,
  Bloqueo,
  Extra,
  ExtraDeTurno,
  MiembroEquipo,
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
  turno_no_compartible: { texto: 'Solo se comparten turnos próximos y no cancelados.', codigo: 'validacion' },
  turno_no_terminado: { texto: 'El turno todavía no terminó.', codigo: 'validacion' },
  turno_no_comenzado: { texto: 'El turno todavía no empezó.', codigo: 'validacion' },
  estado_no_valido: { texto: 'Ese turno ya no espera una seña.', codigo: 'conflicto' },
  reserva_vencida: { texto: 'El tiempo para cobrar la seña venció y el turno se liberó.', codigo: 'conflicto' },
  hold_vencido: { texto: 'La reserva venció antes de confirmarse. Cargala de nuevo.', codigo: 'conflicto' },
  permiso_denegado: { texto: 'No tenés permiso para cambiar este local.', codigo: 'permiso' },
  whatsapp_invalido: { texto: 'El WhatsApp tiene que ser +549 (Argentina) o +34 (España), con código de área y número.', codigo: 'validacion' },
  amenities_invalidas: { texto: 'Hay un servicio que no reconocemos. Recargá la página.', codigo: 'validacion' },
  archivo_invalido: { texto: 'El archivo no es válido. Revisá el formato y el tamaño.', codigo: 'validacion' },
  ruta_invalida: { texto: 'La carpeta del archivo no corresponde a este local.', codigo: 'validacion' },
  recurso_no_encontrado: { texto: 'Esa cancha ya no existe.', codigo: 'no_encontrado' },
  foto_no_pertenece_al_local: { texto: 'Esa foto ya no está en este local.', codigo: 'no_encontrado' },
  estado_no_cobrable: { texto: 'Solo se cobra el saldo de un turno confirmado o completado.', codigo: 'validacion' },
  supera_saldo: { texto: 'El monto supera el saldo que queda por cobrar de ese turno.', codigo: 'validacion' },
  horarios_invalidos: { texto: 'Revisá los horarios: cada tramo tiene que cerrar después de abrir.', codigo: 'validacion' },
  horario_solapado: { texto: 'Hay tramos del mismo día que se pisan. Corregí las horas.', codigo: 'conflicto' },
  sin_canchas: { texto: 'Para publicar el local, cargá al menos una cancha activa.', codigo: 'validacion' },
  sin_horarios: { texto: 'Para publicar el local, cargá los horarios de apertura.', codigo: 'validacion' },
  estado_no_editable: { texto: 'El estado de este local lo administra Tuki. Escribinos si necesitás cambiarlo.', codigo: 'permiso' },
  local_inexistente: { texto: 'Ese local ya no existe.', codigo: 'no_encontrado' },
  slug_en_uso: { texto: 'Ese identificador ya está en uso. Cambiá el nombre del local o el identificador.', codigo: 'conflicto' },
  ciudad_no_disponible: { texto: 'Esa ciudad todavía no recibe locales.', codigo: 'validacion' },
  zona_horaria_invalida: { texto: 'La zona horaria de la ciudad no es válida.', codigo: 'validacion' },
  sesion_requerida: { texto: 'Tu sesión venció. Volvé a ingresar.', codigo: 'sesion' },
  tarifa_no_encontrada: { texto: 'Esa tarifa ya no existe. Recargá la lista.', codigo: 'no_encontrado' },
  local_no_encontrado: { texto: 'No encontramos el local.', codigo: 'no_encontrado' },
  turno_fijo_solapado: { texto: 'Ese horario ya tiene un turno fijo en esa cancha. Elegí otra hora o cancha.', codigo: 'conflicto' },
  falta_telefono: { texto: 'Para un turno fijo hace falta un teléfono de contacto.', codigo: 'validacion' },
  telefono_invalido: { texto: 'El teléfono no es válido. Escribilo con código de área.', codigo: 'validacion' },
  nombre_invalido: { texto: 'Escribí el nombre de quien reserva (al menos 2 letras).', codigo: 'validacion' },
  notas_muy_largas: { texto: 'Las notas son demasiado largas. Acortalas.', codigo: 'validacion' },
  abono_vencido: { texto: 'El abono ya venció. Cargá un turno fijo nuevo.', codigo: 'conflicto' },
  ya_es_turno_fijo: { texto: 'Este turno ya es parte de un turno fijo.', codigo: 'conflicto' },
  no_es_turno_fijo: { texto: 'Este turno no es parte de un turno fijo.', codigo: 'validacion' },
  sena_cobrada: { texto: 'Ya se cobró la seña de este abono. No se puede pausar: cancelalo o seguí con el turno.', codigo: 'conflicto' },
  turno_pasado: { texto: 'Ese turno ya pasó.', codigo: 'validacion' },
  fuera_de_horario: { texto: 'Ese horario queda fuera del horario de atención del local.', codigo: 'validacion' },
  turno_fijo_no_encontrado: { texto: 'Ese turno fijo ya no existe.', codigo: 'no_encontrado' },
  semanas_fuera_de_rango: { texto: 'Elegí 8, 12 o 26 semanas.', codigo: 'validacion' },
  duracion_no_permitida: { texto: 'Esa duración no se vende en esta cancha. Elegí otra.', codigo: 'validacion' },
  duraciones_invalidas: { texto: 'Elegí una duración, o dos como máximo.', codigo: 'validacion' },
  persona_sin_cuenta: { texto: 'Esa persona todavía no creó su cuenta en Tuki. Pedile que se registre con su DNI o NIE y después la sumás.', codigo: 'no_encontrado' },
  ya_es_miembro: { texto: 'Esa persona ya tiene acceso a este local.', codigo: 'conflicto' },
  rol_invalido: { texto: 'El rol tiene que ser titular o encargado.', codigo: 'validacion' },
  no_es_miembro: { texto: 'Esa persona ya no tiene acceso a este local. Recargá el equipo.', codigo: 'no_encontrado' },
  ultimo_titular: { texto: 'Tiene que quedar al menos un titular en el local.', codigo: 'conflicto' },
  precio_menor_a_lo_pagado: { texto: 'Ese horario cuesta menos que lo que ya se cobró de este turno. Elegí otro.', codigo: 'validacion' },
  horario_pasado: { texto: 'Ese horario ya pasó. Elegí otro.', codigo: 'validacion' },
  importe_invalido: { texto: 'El importe no es válido.', codigo: 'validacion' },
  clave_invalida: { texto: 'Esa clave de cliente no es válida.', codigo: 'validacion' },
  estado_no_reprogramable: { texto: 'Este turno ya no se puede cambiar de horario.', codigo: 'conflicto' },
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
    supabase.from('resources').select('id, nombre, duracion_minutos, duraciones_permitidas').eq('venue_id', venueId).eq('activo', true).order('orden').order('nombre'),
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
    canchas: (canchas.data ?? []).map((c) => ({ id: c.id, nombre: c.nombre, duraciones: c.duraciones_permitidas ?? [c.duracion_minutos] })),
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
  'id, codigo, resource_id, contacto_nombre, contacto_telefono, inicia_en, termina_en, estado, monto_total_centavos, monto_sena_centavos, sena_cobrada_en, recurring_booking_id, notas, resources(nombre)';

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
  recurring_booking_id: string | null;
  notas: string | null;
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
  const { data, error } = await supabase.rpc('crear_reserva', {
    p_resource_id: sinValor<string>(datos.canchaId),
    p_inicia_en: datos.iniciaEn,
    p_nombre: nombre,
    p_telefono: datos.telefono.trim() || undefined,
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

// ---- Ficha del local: datos, fotos, logo y canchas ----
// Las escrituras usan las RPC de la ficha del local (guardar_ficha_local, guardar_recurso,
// registrar_foto_local, registrar_logo_local, quitar_foto_local). Las fotos y el logo se suben a Storage
// en la carpeta del local; la RPC verifica que la ruta sea de ese local antes de registrarla.

export async function obtenerFichaEditable(venueId: string): Promise<{ ficha: FichaEditable; categorias: CategoriaOpcion[] }> {
  const [v, cats] = await Promise.all([
    supabase
      .from('venues')
      .select('id, nombre, direccion, barrio, referencia_acceso, whatsapp, pausado_whatsapp, latitud, longitud, descripcion, amenities, logo_path, logo_estado')
      .eq('id', venueId)
      .single(),
    supabase.from('categories').select('id, nombre').eq('activa', true).order('nombre'),
  ]);
  if (v.error) throw aErrorPanel(v.error);
  if (cats.error) throw aErrorPanel(cats.error);
  const d = v.data;
  const am = (d.amenities ?? {}) as Record<string, unknown>;
  return {
    ficha: {
      id: d.id,
      nombre: d.nombre,
      direccion: d.direccion ?? '',
      barrio: d.barrio ?? '',
      referencia: d.referencia_acceso ?? '',
      whatsapp: d.whatsapp ?? '',
      pausadoWhatsapp: Boolean(d.pausado_whatsapp),
      latitud: d.latitud === null ? '' : String(d.latitud),
      longitud: d.longitud === null ? '' : String(d.longitud),
      descripcion: d.descripcion ?? '',
      servicios: Object.fromEntries(Object.keys(AMENITIES).map((k) => [k, am[k] === true])),
      logoEstado: d.logo_estado,
      tieneLogo: d.logo_path !== null,
    },
    categorias: (cats.data ?? []).map((c) => ({ id: c.id, nombre: c.nombre })),
  };
}

export async function listarFotosLocal(venueId: string): Promise<FotoLocal[]> {
  const { data, error } = await supabase.from('venue_fotos').select('id, orden, estado').eq('venue_id', venueId).order('orden');
  if (error) throw aErrorPanel(error);
  return (data ?? []).map((f) => ({ id: f.id, orden: f.orden, estado: f.estado }));
}

export async function listarCanchasEditables(venueId: string): Promise<CanchaEditable[]> {
  const { data, error } = await supabase
    .from('resources')
    .select('id, nombre, category_id, precio_base_centavos, duracion_minutos, duraciones_permitidas, techada, superficie, activo')
    .eq('venue_id', venueId)
    .order('orden')
    .order('nombre');
  if (error) throw aErrorPanel(error);
  return (data ?? []).map((r) => ({
    id: r.id,
    nombre: r.nombre,
    categoriaId: r.category_id,
    precioCentavos: Number(r.precio_base_centavos),
    duracionMinutos: r.duracion_minutos,
    duracionesPermitidas: r.duraciones_permitidas ?? [r.duracion_minutos],
    techada: r.techada,
    superficie: r.superficie ?? '',
    activo: r.activo,
  }));
}

export type DatosFicha = Omit<FichaEditable, 'id' | 'logoEstado' | 'tieneLogo'>;

export async function guardarFichaEditable(venueId: string, d: DatosFicha): Promise<void> {
  const wa = d.whatsapp.replace(/[\s()-]/g, '');
  if (wa && !/^\+549\d{10,11}$/.test(wa) && !/^\+34\d{9}$/.test(wa)) {
    throw new ErrorPanel('El WhatsApp tiene que ser +549 (Argentina) o +34 (España), con código de área y número. Ejemplos: +5493492123456, +34612345678.', 'validacion');
  }
  if (!d.direccion.trim()) throw new ErrorPanel('Escribí la dirección.', 'validacion');
  const lat = d.latitud.trim();
  const lng = d.longitud.trim();
  const amenities = Object.fromEntries(Object.keys(AMENITIES).map((k) => [k, d.servicios[k] === true]));
  const { error } = await supabase.rpc('guardar_ficha_local', {
    p_venue_id: venueId,
    p_barrio: d.barrio,
    p_direccion: d.direccion,
    p_referencia: d.referencia,
    p_whatsapp: wa,
    p_pausado_whatsapp: d.pausadoWhatsapp,
    // La función acepta null (sin dato). Los tipos generados no lo reflejan, por eso el cast.
    p_latitud: lat ? Number(lat) : (null as unknown as number),
    p_longitud: lng ? Number(lng) : (null as unknown as number),
    p_amenities: amenities,
    p_descripcion: d.descripcion,
  });
  if (error) throw aErrorPanel(error);
}

export type DatosCancha = Omit<CanchaEditable, 'id'>;

/**
 * Crea (id null) o edita una cancha. El precio llega en pesos o euros y se guarda en centavos.
 * Las duraciones que se venden van en `duracionesPermitidas`: la base de la cancha es la menor (la que usa el servidor como turno mínimo).
 */
export async function guardarCancha(venueId: string, id: string | null, d: DatosCancha): Promise<void> {
  const nombre = d.nombre.trim();
  if (nombre.length < 2) throw new ErrorPanel('Escribí el nombre de la cancha.', 'validacion');
  if (!Number.isInteger(d.precioCentavos) || d.precioCentavos < 0) {
    throw new ErrorPanel('El precio tiene que ser un número igual o mayor a cero.', 'validacion');
  }
  const duraciones = [...new Set(d.duracionesPermitidas)].sort((a, b) => a - b);
  if (duraciones.length < 1 || duraciones.length > 2) {
    throw new ErrorPanel('Elegí una duración, o dos como máximo.', 'validacion');
  }
  const { data, error } = await supabase.rpc('guardar_recurso', {
    p_venue_id: venueId,
    // null crea una cancha nueva; el tipo generado no lo admite, por eso el cast.
    p_id: id as unknown as string,
    p_category_id: d.categoriaId,
    p_nombre: nombre,
    p_precio_base_centavos: d.precioCentavos,
    p_duracion_minutos: duraciones[0] ?? d.duracionMinutos,
    p_techada: d.techada,
    p_superficie: d.superficie.trim() || undefined,
    p_activo: d.activo,
  });
  if (error) throw aErrorPanel(error);
  const canchaId = (data as unknown as { id: string }).id;
  const { error: errDuraciones } = await supabase.rpc('guardar_duraciones_cancha', {
    p_resource_id: canchaId,
    p_duraciones: duraciones as unknown as number[],
  });
  if (errDuraciones) throw aErrorPanel(errDuraciones);
}

// ---- Equipo del local (sólo titular) ----

type FilaEquipo = { user_id: string; rol: string; nombre: string; apellido: string; dni: string; creado_en: string };

/** Lista de personas con acceso al local, con nombre y DNI/NIE. El servidor rechaza a quien no es titular. */
export async function listarEquipo(venueId: string): Promise<MiembroEquipo[]> {
  const { data, error } = await supabase.rpc('listar_equipo_local', { p_venue_id: venueId });
  if (error) throw aErrorPanel(error);
  return ((data ?? []) as unknown as FilaEquipo[]).map((f) => ({
    userId: f.user_id,
    rol: f.rol === 'owner' ? 'owner' : 'staff',
    nombre: f.nombre,
    apellido: f.apellido,
    dni: f.dni,
    creadoEn: f.creado_en,
  }));
}

/** Da acceso al local a una persona que ya tiene cuenta, identificada por su DNI o NIE. */
export async function agregarMiembro(venueId: string, dni: string, rol: 'owner' | 'staff'): Promise<void> {
  const { error } = await supabase.rpc('agregar_miembro_local', { p_venue_id: venueId, p_dni: dni.trim(), p_rol: rol });
  if (error) throw aErrorPanel(error);
}

export async function cambiarRolMiembro(venueId: string, userId: string, rol: 'owner' | 'staff'): Promise<void> {
  const { error } = await supabase.rpc('cambiar_rol_miembro', { p_venue_id: venueId, p_user_id: userId, p_rol: rol });
  if (error) throw aErrorPanel(error);
}

export async function quitarMiembro(venueId: string, userId: string): Promise<void> {
  const { error } = await supabase.rpc('quitar_miembro_local', { p_venue_id: venueId, p_user_id: userId });
  if (error) throw aErrorPanel(error);
}

const LIMITES_IMAGEN = {
  foto: { bucket: 'locales-fotos', maximo: 5 * 1024 * 1024, tipos: ['image/jpeg', 'image/png', 'image/webp'], rpc: 'registrar_foto_local' },
  logo: { bucket: 'locales-logos', maximo: 1024 * 1024, tipos: ['image/png', 'image/webp'], rpc: 'registrar_logo_local' },
} as const;

/** Sube una foto o el logo a Storage y lo registra en el local (queda pendiente de revisión). */
export async function subirImagenLocal(venueId: string, tipo: keyof typeof LIMITES_IMAGEN, archivo: File): Promise<void> {
  const reglas = LIMITES_IMAGEN[tipo];
  if (!(reglas.tipos as readonly string[]).includes(archivo.type)) {
    throw new ErrorPanel(tipo === 'foto' ? 'La foto tiene que ser JPG, PNG o WebP.' : 'El logo tiene que ser PNG o WebP.', 'validacion');
  }
  if (archivo.size > reglas.maximo) {
    throw new ErrorPanel(tipo === 'foto' ? 'La foto pesa más de 5 MB.' : 'El logo pesa más de 1 MB.', 'validacion');
  }
  const extension = archivo.type === 'image/jpeg' ? 'jpg' : archivo.type === 'image/png' ? 'png' : 'webp';
  const ruta = `${venueId}/${crypto.randomUUID()}.${extension}`;
  const { error: errSubida } = await supabase.storage.from(reglas.bucket).upload(ruta, archivo, { contentType: archivo.type, upsert: false });
  if (errSubida) throw new ErrorPanel('No pudimos subir el archivo. Probá de nuevo.', 'servidor');
  const { error } = await supabase.rpc(reglas.rpc, { p_venue_id: venueId, p_path: ruta });
  if (error) throw aErrorPanel(error);
}

/** Quita la foto del local y borra su archivo de Storage. Si el borrado del archivo falla, la foto ya no se ve. */
export async function quitarFotoLocal(fotoId: string): Promise<void> {
  const { data: ruta, error } = await supabase.rpc('quitar_foto_local', { p_foto_id: fotoId });
  if (error) throw aErrorPanel(error);
  if (typeof ruta === 'string' && ruta) {
    const { error: errBorrado } = await supabase.storage.from('locales-fotos').remove([ruta]);
    if (errBorrado) console.warn('No se pudo borrar el archivo de la foto quitada:', errBorrado.message);
  }
}

/** Enlace público /t/[token] del turno. Lo crea el servidor; el personal del local también puede hacerlo. */
export async function crearEnlaceTurno(bookingId: string): Promise<string> {
  const { data, error } = await supabase.rpc('crear_enlace_turno', { p_booking_id: bookingId });
  if (error) throw aErrorPanel(error);
  const fila = Array.isArray(data) ? data[0] : data;
  if (!fila?.token) throw new ErrorPanel('No pudimos crear el enlace del turno.', 'servidor');
  return `${window.location.origin}/t/${fila.token}`;
}

// ---- Horarios y publicación del local ----
// Horarios: la RPC reemplaza la semana completa en una transacción. Los días sin tramos quedan cerrados.
// Publicar: la RPC exige al menos una cancha activa y un horario; el servidor decide, no la pantalla.

export async function obtenerHorarios(venueId: string): Promise<TramoHorario[]> {
  const { data, error } = await supabase
    .from('operating_hours')
    .select('dia_semana, abre_min, cierra_min')
    .eq('venue_id', venueId)
    .order('dia_semana')
    .order('abre_min');
  if (error) throw aErrorPanel(error);
  return (data ?? []).map((h) => ({ diaSemana: h.dia_semana, abreMin: h.abre_min, cierraMin: h.cierra_min }));
}

export async function guardarHorarios(venueId: string, tramos: TramoHorario[]): Promise<void> {
  const { error } = await supabase.rpc('guardar_horarios_local', {
    p_venue_id: venueId,
    p_horarios: tramos.map((t) => ({ dia_semana: t.diaSemana, abre_min: t.abreMin, cierra_min: t.cierraMin })),
  });
  if (error) throw aErrorPanel(error);
}

export async function obtenerEstadoLocal(venueId: string): Promise<EstadoLocal> {
  const { data, error } = await supabase.from('venues').select('estado').eq('id', venueId).single();
  if (error) throw aErrorPanel(error);
  return data.estado as EstadoLocal;
}

/** Publica (true) u oculta (false) el local. Solo alterna entre pendiente y activo. */
export async function cambiarPublicacionLocal(venueId: string, publicado: boolean): Promise<EstadoLocal> {
  const { data, error } = await supabase.rpc('cambiar_estado_local', { p_venue_id: venueId, p_activo: publicado });
  if (error) throw aErrorPanel(error);
  return (data as unknown as { estado: string }).estado as EstadoLocal;
}

// ---- Alta de local ----

export type CiudadAlta = 'Rafaela' | 'Madrid';

/** Nombre exacto de la ciudad en la base (crear_local lo busca sin distinguir mayúsculas) y su zona horaria. */
export const CIUDADES_ALTA: Record<CiudadAlta, { nombre: string; zonaHoraria: string; pais: string }> = {
  Rafaela: { nombre: 'Rafaela', zonaHoraria: 'America/Argentina/Buenos_Aires', pais: 'Argentina' },
  Madrid: { nombre: 'Madrid', zonaHoraria: 'Europe/Madrid', pais: 'España' },
};

export type DatosAltaLocal = {
  nombre: string;
  slug: string;
  direccion: string;
  whatsapp: string;
  ciudad: CiudadAlta;
};

/** Crea el local en estado pendiente y deja a la persona como titular. Se publica después desde "Mi local". */
export async function crearLocal(d: DatosAltaLocal): Promise<{ id: string; nombre: string }> {
  const nombre = d.nombre.trim();
  const slug = d.slug.trim().toLowerCase();
  const direccion = d.direccion.trim();
  const wa = d.whatsapp.replace(/[\s()-]/g, '');
  if (nombre.length < 2 || nombre.length > 80) throw new ErrorPanel('El nombre tiene que tener entre 2 y 80 caracteres.', 'validacion');
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || slug.length < 3 || slug.length > 60) {
    throw new ErrorPanel('El identificador solo puede tener letras sin acento, números y guiones (entre 3 y 60 caracteres).', 'validacion');
  }
  if (direccion.length < 3 || direccion.length > 160) throw new ErrorPanel('Escribí la dirección (entre 3 y 160 caracteres).', 'validacion');
  if (wa && !/^\+549\d{10,11}$/.test(wa) && !/^\+34\d{9}$/.test(wa)) {
    throw new ErrorPanel('El WhatsApp tiene que ser +549 (Argentina) o +34 (España), con código de área y número.', 'validacion');
  }
  const { data, error } = await supabase.rpc('crear_local', {
    p_nombre: nombre,
    p_slug: slug,
    p_direccion: direccion,
    p_whatsapp: wa || undefined,
    p_ciudad: CIUDADES_ALTA[d.ciudad].nombre,
    p_zona_horaria: CIUDADES_ALTA[d.ciudad].zonaHoraria,
  });
  if (error) throw aErrorPanel(error);
  const fila = data as unknown as { id: string; nombre: string };
  return { id: fila.id, nombre: fila.nombre };
}

// ---- Turnos fijos (abonos semanales) ----
// Las escrituras van por RPC security definer: el servidor valida permisos, solapamientos, seña y plazos.
// La lectura usa RLS: el personal del local ve sus turnos fijos y sus ocurrencias.

const COLUMNAS_FIJO =
  'id, resource_id, dia_semana, inicio_min, fin_min, nombre_cliente, telefono, fecha_inicio, fecha_fin, estado, notas, resources(nombre)';

type FilaFijo = {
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
function diaDeLaSemana(ymd: string): number {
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
  const { data, error } = await supabase.rpc('crear_reserva_recurrente', {
    p_resource_id: d.canchaId,
    p_dia_semana: diaDeLaSemana(d.fecha),
    p_inicio_min: minutosLocales(new Date(d.iniciaEn), ficha.zonaHoraria),
    p_nombre: nombre,
    p_telefono: d.telefono.trim(),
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


// ---- Tarifas por franja y cobros del local ----

/** Las RPC declaran algunos parámetros opcionales como obligatorios; en SQL aceptan null. */
const sinValor = <T,>(v: T | null): T => v as T;

const COLUMNAS_TARIFA =
  'id, resource_id, etiqueta, dias_semana, desde_min, hasta_min, precio_centavos, prioridad, vigente_desde, vigente_hasta, activa, resources(nombre)';

type FilaTarifa = {
  id: string;
  resource_id: string | null;
  etiqueta: string;
  dias_semana: number[] | null;
  desde_min: number;
  hasta_min: number;
  precio_centavos: number;
  prioridad: number;
  vigente_desde: string | null;
  vigente_hasta: string | null;
  activa: boolean;
  resources: { nombre: string } | null;
};

/** Tarifas del local: activas primero, después por prioridad. Las inactivas se conservan como historial. */
export async function listarTarifas(ficha: FichaLocal): Promise<Tarifa[]> {
  const { data, error } = await supabase
    .from('pricing_rules')
    .select(COLUMNAS_TARIFA)
    .eq('venue_id', ficha.id)
    .order('activa', { ascending: false })
    .order('prioridad', { ascending: false })
    .order('creado_en');
  if (error) throw aErrorPanel(error);
  return ((data ?? []) as unknown as FilaTarifa[]).map((f) => ({
    id: f.id,
    canchaId: f.resource_id,
    cancha: f.resources?.nombre ?? 'Todas las canchas',
    etiqueta: f.etiqueta,
    dias: f.dias_semana ? f.dias_semana.map(Number) : null,
    desdeMin: f.desde_min,
    hastaMin: f.hasta_min,
    precioCentavos: Number(f.precio_centavos),
    prioridad: f.prioridad,
    vigenteDesde: f.vigente_desde,
    vigenteHasta: f.vigente_hasta,
    activa: f.activa,
  }));
}

/** Crea o actualiza una tarifa. El servidor valida permisos, franja y precio; no se borra: se desactiva. */
export async function guardarTarifa(ficha: FichaLocal, t: NuevaTarifa): Promise<void> {
  const etiqueta = t.etiqueta.trim();
  if (etiqueta.length < 2) throw new ErrorPanel('Ponele un nombre a la tarifa, por ejemplo "Tarde" o "Nocturna con luz".', 'validacion');
  if (!Number.isInteger(t.precioCentavos) || t.precioCentavos < 0) throw new ErrorPanel('El precio no es válido.', 'validacion');
  if (t.hastaMin <= t.desdeMin) throw new ErrorPanel('La franja tiene que terminar después de empezar.', 'validacion');
  const { error } = await supabase.rpc('guardar_tarifa', {
    p_venue_id: ficha.id,
    p_id: sinValor<string>(t.id),
    p_resource_id: sinValor<string>(t.canchaId),
    p_etiqueta: etiqueta,
    p_dias_semana: sinValor<number[]>(t.dias),
    p_desde_min: t.desdeMin,
    p_hasta_min: t.hastaMin,
    p_precio_centavos: t.precioCentavos,
    p_prioridad: t.prioridad,
    p_vigente_desde: sinValor<string>(t.vigenteDesde),
    p_vigente_hasta: sinValor<string>(t.vigenteHasta),
    p_activa: t.activa,
  });
  if (error) throw aErrorPanel(error);
}

/** Cuenta de cobro del local. Solo el titular la lee completa: el resto recibe vacío. */
export async function obtenerCuentaCobro(venueId: string): Promise<CuentaCobro> {
  const { data, error } = await supabase
    .from('venue_payment_accounts')
    .select('proveedor, cuenta_referencia')
    .eq('venue_id', venueId)
    .maybeSingle();
  if (error) throw aErrorPanel(error);
  return {
    proveedor: (data?.proveedor as ProveedorCobro | undefined) ?? null,
    referencia: data?.cuenta_referencia ?? '',
  };
}

/** Guarda alias o CBU y el medio de cobro. La base admite una sola cuenta por local. */
export async function guardarCuentaCobro(venueId: string, proveedor: ProveedorCobro, referencia: string): Promise<void> {
  const ref = referencia.trim();
  if (ref.length > 120) throw new ErrorPanel('El alias o CBU no puede superar los 120 caracteres.', 'validacion');
  const { error } = await supabase.rpc('guardar_cuenta_cobro', {
    p_venue_id: venueId,
    p_proveedor: proveedor,
    p_cuenta_referencia: ref === '' ? undefined : ref,
  });
  if (error) throw aErrorPanel(error);
}

/**
 * Cambia el porcentaje de seña. `actualizar_local` reemplaza todos sus campos, así que se leen
 * los actuales y se devuelven sin cambios: solo cambia la seña.
 */
export async function guardarSenaPorcentaje(venueId: string, porcentaje: number): Promise<void> {
  if (!Number.isInteger(porcentaje) || porcentaje < 0 || porcentaje > 100) {
    throw new ErrorPanel('La seña tiene que ser un número entero entre 0 y 100.', 'validacion');
  }
  const { data: actual, error: errorLectura } = await supabase
    .from('venues')
    .select('descripcion, cancelacion_horas, politica_cancelacion, amenities, fotos')
    .eq('id', venueId)
    .single();
  if (errorLectura) throw aErrorPanel(errorLectura);
  const { error } = await supabase.rpc('actualizar_local', {
    p_venue_id: venueId,
    p_descripcion: actual.descripcion,
    p_sena_porcentaje: porcentaje,
    p_cancelacion_horas: actual.cancelacion_horas,
    p_politica_cancelacion: actual.politica_cancelacion,
    p_amenities: actual.amenities,
    p_fotos: actual.fotos,
  });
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
function instanteLocal(fecha: string, minutos: number, zona: string): Date {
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

function validarBloqueo(datos: NuevoBloqueo): string {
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

// ---- Extras (catálogo y cargos por turno) ----

/** Catálogo del local: activos e inactivos. Los inactivos no se suman a turnos (ver SeccionExtras). */
export async function listarExtras(ficha: FichaLocal): Promise<Extra[]> {
  const { data, error } = await supabase
    .from('venue_extras')
    .select('id, nombre, precio_centavos, activo')
    .eq('venue_id', ficha.id)
    .order('nombre');
  if (error) throw aErrorPanel(error);
  return (data ?? []).map((e) => ({ id: e.id, nombre: e.nombre, precioCentavos: Number(e.precio_centavos), activo: e.activo }));
}

/** Crea o edita un extra. Cambiar el precio no altera los extras ya cargados en turnos. */
export async function guardarExtra(ficha: FichaLocal, datos: { id: string | null; nombre: string; precioCentavos: number; activo: boolean }): Promise<void> {
  const nombre = datos.nombre.trim();
  if (nombre.length < 1 || nombre.length > 60) throw new ErrorPanel('El nombre tiene entre 1 y 60 caracteres.', 'validacion');
  if (!Number.isInteger(datos.precioCentavos) || datos.precioCentavos < 0) throw new ErrorPanel('El precio no puede ser negativo.', 'validacion');
  const { error } = await supabase.rpc('guardar_extra', {
    p_venue_id: ficha.id,
    p_id: sinValor<string>(datos.id),
    p_nombre: nombre,
    p_precio_centavos: datos.precioCentavos,
    p_activo: datos.activo,
  });
  if (error) throw aErrorPanel(error);
}

/** Extras cargados en un turno. */
export async function listarExtrasDeTurno(turnoId: string): Promise<ExtraDeTurno[]> {
  const { data, error } = await supabase
    .from('booking_extras')
    .select('id, nombre_congelado, precio_congelado_centavos, cantidad')
    .eq('booking_id', turnoId)
    .order('creado_en');
  if (error) throw aErrorPanel(error);
  return (data ?? []).map((x) => ({ id: x.id, nombre: x.nombre_congelado, precioCentavos: Number(x.precio_congelado_centavos), cantidad: x.cantidad }));
}

/**
 * Suma un extra a un turno activo. El servidor congela precio y nombre y suma el total del turno.
 * Devuelve el monto agregado (precio × cantidad) para que la pantalla actualice el total.
 */
export async function agregarExtraTurno(turnoId: string, extraId: string, cantidad: number): Promise<number> {
  if (!Number.isInteger(cantidad) || cantidad < 1 || cantidad > 20) throw new ErrorPanel('La cantidad va de 1 a 20.', 'validacion');
  const { data, error } = await supabase.rpc('agregar_extra_reserva', { p_booking_id: turnoId, p_extra_id: extraId, p_cantidad: cantidad });
  if (error) {
    if (error.message === 'extra_no_disponible') throw new ErrorPanel('Ese extra ya no está disponible. Recargá la pantalla.', 'validacion');
    if (error.message === 'transicion_invalida') throw new ErrorPanel('Este turno ya no admite extras.', 'validacion');
    throw aErrorPanel(error);
  }
  return Number(data.precio_congelado_centavos) * cantidad;
}

// ---- Clientes (CRM del local) y cambio de horario de un turno ----

export type ClientePanel = {
  /** id de la cuenta (uuid) o teléfono de quien reservó sin cuenta. */
  clave: string;
  nombre: string | null;
  reservas: number;
  faltazos: number;
  ultimaReserva: string | null;
  /** true cuando los faltazos llegan al umbral del local. */
  alerta: boolean;
  telefono: string | null;
  dni: string | null;
  bloqueado: boolean;
  nota: string;
};

/** Clientes del local con reservas, faltazos y última visita. Sólo el equipo del local (RPC crm_clientes_local). */
export async function listarClientes(ficha: FichaLocal): Promise<ClientePanel[]> {
  const { data, error } = await supabase.rpc('crm_clientes_local', { p_venue_id: ficha.id });
  if (error) throw aErrorPanel(error);
  return (data ?? []).map((f) => ({
    clave: f.clave ?? '',
    nombre: f.nombre ?? null,
    reservas: Number(f.reservas),
    faltazos: Number(f.no_shows),
    ultimaReserva: f.ultima_reserva ?? null,
    alerta: Boolean(f.alerta),
    telefono: f.telefono ?? null,
    dni: f.dni ?? null,
    bloqueado: Boolean(f.bloqueado),
    nota: f.nota ?? '',
  }));
}

/** Cambia la cancha y/o el horario de un turno existente. El servidor valida horario libre, precio y lo ya cobrado. */
export async function cambiarHorarioTurno(turno: Turno, datos: { iniciaEn: string; canchaId: string }): Promise<void> {
  const { error } = await supabase.rpc('reprogramar_reserva', {
    p_codigo: turno.codigo,
    p_nueva_fecha_inicio: datos.iniciaEn,
    p_nuevo_recurso_id: datos.canchaId,
  });
  if (error) throw aErrorPanel(error);
}

/** Guarda la nota interna y el bloqueo de un cliente en este local. Bloqueado: no puede reservar online aquí. */
export async function guardarClienteLocal(ficha: FichaLocal, datos: { clave: string; nota: string; bloqueado: boolean }): Promise<void> {
  const { error } = await supabase.rpc('guardar_cliente_local', {
    p_venue_id: ficha.id,
    p_clave: datos.clave,
    p_nota: datos.nota,
    p_bloqueado: datos.bloqueado,
  });
  if (error) throw aErrorPanel(error);
}

/** Edita importe total y/o notas internas de un turno. El servidor no deja bajar el importe de lo ya cobrado. */
export async function editarReservaTurno(turno: Turno, datos: { totalCentavos: number; notas: string }): Promise<{ totalCentavos: number; senaCentavos: number; notas: string | null }> {
  const { data, error } = await supabase.rpc('editar_reserva_panel', {
    p_codigo: turno.codigo,
    p_total_centavos: datos.totalCentavos,
    p_notas: datos.notas,
  });
  if (error) {
    if (error.message?.trim() === 'estado_no_editable') {
      throw new ErrorPanel('Este turno ya no se puede editar.', 'conflicto');
    }
    throw aErrorPanel(error);
  }
  if (!data) throw new ErrorPanel('No pudimos guardar el cambio. Probá de nuevo.', 'servidor');
  return { totalCentavos: Number(data.monto_total_centavos), senaCentavos: Number(data.monto_sena_centavos), notas: data.notas };
}
