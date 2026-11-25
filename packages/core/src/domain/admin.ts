// Permisos del backoffice. La lógica es pura: el servidor decide qué rol tiene cada persona (admin_mis_permisos)
// y vuelve a validar cada acción; esto solo sirve para mostrar u ocultar menús.
export type RolAdmin = 'super_admin' | 'ops_manager' | 'support_agent' | 'finance_analyst' | 'merchant_onboarding';

export interface PermisosAdmin {
  rol: RolAdmin;
  nombre?: string;
  /** super_admin: tiene todos los permisos sin enumerarlos. */
  todos: boolean;
  permisos: string[];
}

export const ETIQUETA_ROL: Record<RolAdmin, string> = {
  super_admin: 'Superadministración',
  ops_manager: 'Operaciones',
  support_agent: 'Soporte',
  finance_analyst: 'Finanzas',
  merchant_onboarding: 'Alta de comercios',
};

/** `requerido` null = cualquier integrante del equipo. Un permiso con comodín final ("finance.") no existe: se pide el exacto. */
export function tienePermiso(p: PermisosAdmin | null | undefined, requerido: string | null): boolean {
  if (!p) return false;
  if (requerido === null) return true;
  return p.todos || p.permisos.includes(requerido);
}
