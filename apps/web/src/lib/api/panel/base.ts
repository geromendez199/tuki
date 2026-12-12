// Capa de servicios del panel del local, sobre Supabase.
// Lecturas: tablas con RLS (solo el equipo del local o la administración ven sus filas).
// Escrituras: siempre por RPC security definer; el servidor valida permisos, solapamientos, estados y saldos.
// Solo se usa en el navegador: necesita la sesión de la persona.
import { supabase } from '@tuki/core/src/backend/cliente';
import { fechaDeInstante, minutosLocales } from '@/lib/publico';
import { Moneda } from '@/lib/ciudad';
import { CodigoErrorPanel, FichaLocal, Local, ErrorPanel } from '@/types/panel';

// ---- Errores ----

// Las RPC devuelven un código de negocio en el mensaje. Acá se traduce a un texto para la persona.
export const MENSAJES: Record<string, { texto: string; codigo: CodigoErrorPanel }> = {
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
  whatsapp_invalido: { texto: 'El WhatsApp tiene que empezar con +549, con código de área y número.', codigo: 'validacion' },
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
  ciudad_invalida: { texto: 'La ciudad no es válida. Elegí la dirección de la lista o revisá el nombre de la ciudad.', codigo: 'validacion' },
  provincia_invalida: { texto: 'Elegí una provincia de Argentina.', codigo: 'validacion' },
  ubicacion_invalida: { texto: 'La ubicación de la dirección no está en Argentina. Elegí otra sugerencia o cargala a mano.', codigo: 'validacion' },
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

export type ErrorServidor = { code?: string; message?: string; name?: string; status?: number };

export function aErrorPanel(e: unknown): ErrorPanel {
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

export const aUtc = (ymd: string) => {
  const [a, m, d] = ymd.split('-').map(Number);
  return Date.UTC(a ?? 1970, (m ?? 1) - 1, d ?? 1);
};

/** Instante en que empieza el día `fecha` (YYYY-MM-DD) en la zona indicada. */
export function inicioDelDia(fecha: string, zona: string): Date {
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

export function limitesDelDia(fecha: string, zona: string): { desde: string; hasta: string } {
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
    supabase.from('venues').select('id, nombre, zona_horaria, sena_porcentaje, cancelacion_horas').eq('id', venueId).single(),
    supabase.from('resources').select('id, nombre, duracion_minutos, duraciones_permitidas').eq('venue_id', venueId).eq('activo', true).order('orden').order('nombre'),
  ]);
  if (local.error) throw aErrorPanel(local.error);
  if (canchas.error) throw aErrorPanel(canchas.error);
  return {
    id: local.data.id,
    nombre: local.data.nombre,
    zonaHoraria: local.data.zona_horaria,
    moneda: 'ARS' satisfies Moneda,
    senaPorcentaje: local.data.sena_porcentaje,
    cancelacionHoras: local.data.cancelacion_horas,
    canchas: (canchas.data ?? []).map((c) => ({ id: c.id, nombre: c.nombre, duraciones: c.duraciones_permitidas ?? [c.duracion_minutos] })),
  };
}
