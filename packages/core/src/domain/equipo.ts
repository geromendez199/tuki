// Equipo del comercio: roles, textos y reglas de pantalla. Pura. El servidor valida cada acción y garantiza que siempre quede un encargado.
export type RolLocal = 'encargado' | 'staff';
export interface MiembroEquipo { usuario: string; rol: RolLocal; desde: string; email: string | null; es_yo: boolean }
export interface InvitacionPendiente { ref: string; rol: RolLocal; vence: string }
export interface EquipoLocal { miembros: MiembroEquipo[]; invitaciones: InvitacionPendiente[] }

export const ETIQUETA_ROL: Record<RolLocal, string> = { encargado: 'Encargado', staff: 'Staff' };
export const DESCRIPCION_ROL: Record<RolLocal, string> = {
  encargado: 'Maneja pedidos, catálogo, horarios, finanzas y el equipo.',
  staff: 'Atiende pedidos, reclamos y catálogo. No ve finanzas ni cambia horarios.',
};

/** ¿Puede gestionar el local? Encargado del local, o Atención Tuki. */
export function puedeGestionar(roles: { operador: boolean; locales: { id: string; rol?: string }[] } | undefined, localId: string | null): boolean {
  if (!roles || !localId) return false;
  if (roles.operador) return true;
  return roles.locales.find((l) => l.id === localId)?.rol === 'encargado';
}

export function nombreMiembro(m: Pick<MiembroEquipo, 'email' | 'es_yo'>): string {
  return `${m.email ?? 'Cuenta sin email'}${m.es_yo ? ' (vos)' : ''}`;
}
export const cantidadEncargados = (miembros: MiembroEquipo[]) => miembros.filter((m) => m.rol === 'encargado').length;
/** Un encargado único no puede bajar de rol ni irse: el servidor también lo impide. */
export function esUnicoEncargado(miembros: MiembroEquipo[], m: MiembroEquipo): boolean {
  return m.rol === 'encargado' && cantidadEncargados(miembros) <= 1;
}
export function venceTexto(iso: string, ahora: Date = new Date()): string {
  const dias = Math.ceil((new Date(iso).getTime() - ahora.getTime()) / 86_400_000);
  return dias <= 1 ? 'Vence hoy o mañana' : `Vence en ${dias} días`;
}
export const MAX_EQUIPO = 10;
