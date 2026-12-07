// Capa de servicios del panel del local: ver ./base.ts para el contrato general (RLS, RPC security definer, solo navegador).
import { supabase } from '@tuki/core/src/backend/cliente';
import { FichaLocal, Turno, ErrorPanel } from '@/types/panel';
import { aErrorPanel } from './base';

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
