import { supabase } from './cliente';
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
};

const aFecha = (s: string) => new Date(s);
const aEntero = (n: number | string) => (typeof n === 'string' ? Number(n) : n);

/** Turnos del día para un recurso. `fecha` es YYYY-MM-DD en hora de Rafaela. */
export async function disponibilidad(recursoId: string, fecha: string): Promise<SlotDisponible[]> {
  const { data, error } = await supabase.rpc('disponibilidad', { p_resource_id: recursoId, p_fecha: fecha });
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
}

/** Crea la reserva en pending_payment con expires_at (15 min) y devuelve el código. */
export async function crearReserva(d: DatosReserva): Promise<{ codigo: string; expiraEn: Date | null; estado: EstadoReserva }> {
  const { data, error } = await supabase.rpc('crear_reserva', {
    p_resource_id: d.recursoId,
    p_inicia_en: d.iniciaEn.toISOString(),
    p_nombre: d.nombre ?? null,
    p_telefono: d.telefono ?? null,
    p_email: d.email ?? null,
    p_notas: d.notas ?? null,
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
  };
}

/** Cancela por código (cliente sin cuenta) o por id (staff). */
export async function cancelarReserva(opts: { codigo?: string; bookingId?: string; motivo?: string }): Promise<void> {
  const { error } = await supabase.rpc('cancelar_reserva', {
    p_booking_id: opts.bookingId ?? null,
    p_codigo: opts.codigo ? opts.codigo.trim().toUpperCase() : null,
    p_motivo: opts.motivo ?? null,
  });
  if (error) throw aErrorTuki(error);
}
