// Reseñas del local (panel): lectura por RPC del equipo y ocultar por RPC security definer.
// El servidor valida quién puede: el equipo ve la lista; solo el titular (o la plataforma) oculta.
import { supabase } from '@tuki/core/src/backend/cliente';
import { ErrorPanel } from '@/types/panel';
import { aErrorPanel } from './base';

export type ResenaPanel = {
  readonly id: string;
  puntaje: number;
  comentario: string | null;
  autor: string;
  creadoEn: string;
  oculta: boolean;
  /** La plataforma ya la restauró una vez: el titular no puede volver a ocultarla. */
  restaurada: boolean;
  reportesAbiertos: number;
};

const MENSAJES_RESENA: Record<string, string> = {
  resena_restaurada_por_plataforma: 'Tuki revisó esta reseña y la dejó visible. Si seguís en desacuerdo, escribinos.',
  permiso_denegado: 'Solo el titular del local puede ocultar reseñas.',
};

function aErrorResena(e: unknown): ErrorPanel {
  const mensaje = typeof (e as { message?: unknown })?.message === 'string' ? (e as { message: string }).message.trim() : '';
  const propio = MENSAJES_RESENA[mensaje];
  return propio ? new ErrorPanel(propio, mensaje === 'permiso_denegado' ? 'permiso' : 'conflicto') : aErrorPanel(e);
}

/** Reseñas del local, incluidas las ocultas, con la cuenta de reportes abiertos. */
export async function listarResenasPanel(venueId: string): Promise<ResenaPanel[]> {
  const { data, error } = await supabase.rpc('listar_resenas_panel', { p_venue_id: venueId });
  if (error) throw aErrorResena(error);
  return (data ?? []).map((r) => ({
    id: r.id,
    puntaje: Number(r.puntaje),
    comentario: r.comentario,
    autor: r.autor,
    creadoEn: r.creado_en,
    oculta: r.oculta,
    restaurada: r.restaurada,
    reportesAbiertos: Number(r.reportes_abiertos),
  }));
}

/** Oculta o restaura una reseña. Ocultar no borra: la reseña queda guardada. */
export async function moderarResena(resenaId: string, oculta: boolean): Promise<void> {
  const { error } = await supabase.rpc('moderar_resena', { p_resena_id: resenaId, p_oculta: oculta });
  if (error) throw aErrorResena(error);
}
