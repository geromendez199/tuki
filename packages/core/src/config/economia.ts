// Tuki Economy Engine: niveles operativos según el consumo de cuota.
// Los porcentajes vienen de mediciones reales cuando existan; si no, son estimaciones
// cargadas a mano desde el dashboard del proveedor (ver docs/FREE_TIER_BUDGET.md).

export type NivelOperativo = 'NORMAL' | 'ECO' | 'CONSERVATION' | 'CAPACITY_LIMIT';

export const UMBRALES = {
  alerta: 60,
  eco: 75,
  conservacion: 85,
  limiteCapacidad: 90,
} as const;

/** Mayor consumo entre las cuotas medidas (0–100). */
export function nivelOperativo(usoPorcentaje: number): NivelOperativo {
  if (usoPorcentaje >= UMBRALES.limiteCapacidad) return 'CAPACITY_LIMIT';
  if (usoPorcentaje >= UMBRALES.conservacion) return 'CONSERVATION';
  if (usoPorcentaje >= UMBRALES.eco) return 'ECO';
  return 'NORMAL';
}

export function alertaAdministrativa(usoPorcentaje: number): boolean {
  return usoPorcentaje >= UMBRALES.alerta;
}

/** Qué se degrada en cada nivel. Los pedidos activos y los pagos nunca entran en la lista de recortes. */
export const RESTRICCIONES: Record<NivelOperativo, { recortes: string[]; protegido: string[] }> = {
  NORMAL: { recortes: [], protegido: [] },
  ECO: {
    recortes: ['actualizaciones no críticas', 'analítica secundaria', 'descargas de imágenes no críticas'],
    protegido: ['pedidos', 'pagos', 'seguridad', 'soporte'],
  },
  CONSERVATION: {
    recortes: ['funciones intensivas no esenciales', 'carga de archivos no críticos', 'alta de nuevos comercios y repartidores'],
    protegido: ['pedidos', 'pagos', 'seguridad', 'soporte', 'comunicaciones críticas'],
  },
  CAPACITY_LIMIT: {
    recortes: ['nuevos pedidos según capacidad', 'nuevas operaciones no esenciales'],
    protegido: ['pedidos activos', 'pagos', 'soporte', 'seguridad', 'comunicaciones críticas'],
  },
};
