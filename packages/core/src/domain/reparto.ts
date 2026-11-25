// Reglas de la entrega para el repartidor. El servidor vuelve a validar cada paso (avanzar_entrega).
export const ESTADOS_ACTIVOS = ['preparacion', 'listo_reparto', 'en_camino'] as const;

export function entregaActiva(estado: string): boolean {
  return (ESTADOS_ACTIVOS as readonly string[]).includes(estado);
}

export function textoEstadoEntrega(estado: string): string {
  switch (estado) {
    case 'confirmado':
    case 'preparacion':
      return 'El comercio lo está preparando';
    case 'listo_reparto':
      return 'Listo para retirar';
    case 'en_camino':
      return 'En camino al cliente';
    case 'entregado':
      return 'Entregado';
    case 'cancelado':
      return 'Cancelado por Atención';
    default:
      return estado;
  }
}

/** Próxima acción del repartidor según el estado, o null si no le toca hacer nada. */
export function accionEntrega(estado: string): { texto: string; desde: string } | null {
  if (estado === 'listo_reparto') return { texto: 'Ya retiré el pedido', desde: 'listo_reparto' };
  if (estado === 'en_camino') return { texto: 'Lo entregué', desde: 'en_camino' };
  return null;
}

export function puedeLiberar(estado: string): boolean {
  return estado === 'preparacion' || estado === 'listo_reparto';
}

/** Navegación externa (Google Maps) en lugar de un motor de rutas pago. */
export function enlaceNavegacion(destino: { lat: number | null; lng: number | null } | string, ciudad = 'Rafaela, Santa Fe'): string {
  if (typeof destino === 'string') return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${destino}, ${ciudad}`)}`;
  return `https://www.google.com/maps/dir/?api=1&destination=${destino.lat},${destino.lng}`;
}
