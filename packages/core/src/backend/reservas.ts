import { clienteConSesion, supabase } from './cliente';
import { aErrorTuki } from './errores';
import type { EstadoReserva } from '../domain/turnos';

// Wrappers tipados de las RPC de reservas (migración 20261205020000).
// Toda escritura pasa por funciones security definer; acá solo se llama y se traduce el error.

export interface SlotDisponible {
  inicia: Date;
  termina: Date;
  precioCentavos: number;
  disponible: boolean;
}

/** Medio de cobro que el local configuró. Solo viene mientras la seña está pendiente. */
export type MedioCobroLocal = 'mercado_pago' | 'transferencia' | 'efectivo';

export interface ReservaCliente {
  codigo: string;
  estado: EstadoReserva;
  inicia: Date;
  termina: Date;
  montoTotalCentavos: number;
  montoSenaCentavos: number;
  senaCobrada: boolean;
  expiraEn: Date | null;
  local: string;
  direccion: string | null;
  whatsapp: string | null;
  recurso: string;
  recursoId: string;
  venueId: string;
  categoriaId: string;
  /** Zona horaria IANA de la ciudad del local. */
  zona: string;
  /** Moneda de la ciudad del local: ARS o EUR. */
  moneda: string;
  /** Datos para pagar la seña. null cuando la seña ya está cobrada o no corresponde pagarla. */
  cobro: { proveedor: MedioCobroLocal; referencia: string | null } | null;
}

type FilaDisponibilidad = {
  turno_inicia_en: string;
  turno_termina_en: string;
  precio_centavos: number | string;
  disponible: boolean;
};

type FilaConsulta = {
  codigo: string;
  estado: EstadoReserva;
  inicia_en: string;
  termina_en: string;
  monto_total_centavos: number | string;
  monto_sena_centavos: number | string;
  sena_cobrada: boolean;
  expires_at: string | null;
  local: string;
  direccion: string | null;
  whatsapp: string | null;
  recurso: string;
  recurso_id: string;
  venue_id: string;
  categoria_id: string;
  zona_horaria: string;
  moneda: string;
  cobro: { proveedor: MedioCobroLocal; referencia: string | null } | null;
};

const aFecha = (s: string) => new Date(s);
const aEntero = (n: number | string) => (typeof n === 'string' ? Number(n) : n);

/** Turnos del día para un recurso. `fecha` es YYYY-MM-DD en la zona horaria de la ciudad del local. */
export async function disponibilidad(recursoId: string, fecha: string, duracionMinutos?: number): Promise<SlotDisponible[]> {
  const { data, error } = await supabase.rpc('disponibilidad', {
    p_resource_id: recursoId,
    p_fecha: fecha,
    p_duracion_minutos: duracionMinutos,
  });
  if (error) throw aErrorTuki(error);
  return ((data ?? []) as FilaDisponibilidad[]).map((f) => ({
    inicia: aFecha(f.turno_inicia_en),
    termina: aFecha(f.turno_termina_en),
    precioCentavos: aEntero(f.precio_centavos),
    disponible: f.disponible,
  }));
}

export interface DatosReserva {
  recursoId: string;
  iniciaEn: Date;
  nombre?: string;
  telefono?: string;
  email?: string;
  notas?: string;
  /** Token de la sesión de la persona: la reserva queda a su nombre (customer_id). */
  accessToken?: string;
  /** Duración del turno en minutos. Sin valor: la duración base de la cancha. El precio sale del servidor. */
  duracionMinutos?: number;
}

/** Crea la reserva en pending_payment con expires_at (60 min) y devuelve el código. */
export async function crearReserva(d: DatosReserva): Promise<{ codigo: string; expiraEn: Date | null; estado: EstadoReserva }> {
  const { data, error } = await supabase.rpc('crear_reserva', {
    p_resource_id: d.recursoId,
    p_inicia_en: d.iniciaEn.toISOString(),
    p_nombre: d.nombre ?? undefined,
    p_telefono: d.telefono ?? undefined,
    p_email: d.email ?? undefined,
    p_notas: d.notas ?? undefined,
  });
  if (error) throw aErrorTuki(error);
  const r = data as { codigo: string; expires_at: string | null; estado: EstadoReserva };
  return { codigo: r.codigo, expiraEn: r.expires_at ? aFecha(r.expires_at) : null, estado: r.estado };
}

/** Consulta pública por código. Devuelve null si el código no existe. */
export async function consultarReserva(codigo: string): Promise<ReservaCliente | null> {
  const { data, error } = await supabase.rpc('consultar_reserva', { p_codigo: codigo.trim().toUpperCase() });
  if (error) throw aErrorTuki(error);
  if (!data) return null;
  const f = data as FilaConsulta;
  return {
    codigo: f.codigo,
    estado: f.estado,
    inicia: aFecha(f.inicia_en),
    termina: aFecha(f.termina_en),
    montoTotalCentavos: aEntero(f.monto_total_centavos),
    montoSenaCentavos: aEntero(f.monto_sena_centavos),
    senaCobrada: f.sena_cobrada,
    expiraEn: f.expires_at ? aFecha(f.expires_at) : null,
    local: f.local,
    direccion: f.direccion,
    whatsapp: f.whatsapp,
    recurso: f.recurso,
    recursoId: f.recurso_id,
    venueId: f.venue_id,
    categoriaId: f.categoria_id,
    zona: f.zona_horaria,
    moneda: f.moneda,
    cobro: f.cobro ?? null,
  };
}

/** Reprograma un turno por código. El servidor valida plazo, horario libre, precio y que no quede por debajo de lo pagado. */
export async function reprogramarReserva(opts: { codigo: string; inicia: Date; recursoId?: string }): Promise<void> {
  const { error } = await supabase.rpc('reprogramar_reserva', {
    p_codigo: opts.codigo.trim().toUpperCase(),
    p_nueva_fecha_inicio: opts.inicia.toISOString(),
    p_nuevo_recurso_id: opts.recursoId,
  });
  if (error) throw aErrorTuki(error);
}

/** Cancela por código (cliente sin cuenta) o por id (staff). */
export async function cancelarReserva(opts: { codigo?: string; bookingId?: string; motivo?: string }): Promise<void> {
  const { error } = await supabase.rpc('cancelar_reserva', {
    p_booking_id: opts.bookingId ?? undefined,
    p_codigo: opts.codigo ? opts.codigo.trim().toUpperCase() : undefined,
    p_motivo: opts.motivo ?? undefined,
  });
  if (error) throw aErrorTuki(error);
}

export interface HoldCreado {
  id: string;
  codigo: string;
  expiraEn: Date;
  montoSenaCentavos: number;
}

/**
 * Bloquea el turno 7 minutos. El reloj es el del servidor: el cliente muestra expiraEn como contador,
 * pero la reserva solo se confirma si el servidor la sigue considerando vigente.
 */
export async function crearHold(d: DatosReserva): Promise<HoldCreado> {
  const cliente = d.accessToken ? clienteConSesion(d.accessToken) : supabase;
  const { data, error } = await cliente.rpc('crear_hold', {
    p_resource_id: d.recursoId,
    p_inicia_en: d.iniciaEn.toISOString(),
    p_nombre: d.nombre ?? undefined,
    p_telefono: d.telefono ?? undefined,
    p_email: d.email ?? undefined,
    p_notas: d.notas ?? undefined,
    p_duracion_minutos: d.duracionMinutos,
  });
  if (error) throw aErrorTuki(error);
  const h = data as { id: string; codigo: string; expires_at: string; monto_sena_centavos: number | string };
  return { id: h.id, codigo: h.codigo, expiraEn: aFecha(h.expires_at), montoSenaCentavos: aEntero(h.monto_sena_centavos) };
}

/** Pasa el hold a pending_payment (con seña, 60 min) o a confirmed (sin seña). */
export async function confirmarHold(bookingId: string, accessToken?: string): Promise<{ estado: EstadoReserva; expiraEn: Date | null }> {
  const cliente = accessToken ? clienteConSesion(accessToken) : supabase;
  const { data, error } = await cliente.rpc('confirmar_hold', { p_booking_id: bookingId });
  if (error) throw aErrorTuki(error);
  const r = data as { estado: EstadoReserva; expires_at: string | null };
  return { estado: r.estado, expiraEn: r.expires_at ? aFecha(r.expires_at) : null };
}
