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

/** El código de entrega son exactamente 4 dígitos. */
export function codigoValido(texto: string): boolean {
  return /^\d{4}$/.test(texto.trim());
}
export function soloDigitos(texto: string): string {
  return texto.replace(/\D/g, '').slice(0, 4);
}
/** Mensaje tras un código equivocado. */
export function mensajeCodigoIncorrecto(restantes: number | null, bloqueado: boolean): string {
  if (bloqueado) return 'Superaste los intentos. Pedí ayuda a Atención para cerrar esta entrega.';
  if (restantes === null) return 'Ese código no es el del cliente.';
  return `Ese código no es el del cliente. Te ${restantes === 1 ? 'queda 1 intento' : `quedan ${restantes} intentos`}.`;
}

export function puedeLiberar(estado: string): boolean {
  return estado === 'preparacion' || estado === 'listo_reparto';
}

/** Navegación externa (Google Maps) en lugar de un motor de rutas pago. */
export function enlaceNavegacion(destino: { lat: number | null; lng: number | null } | string, ciudad = 'Rafaela, Santa Fe'): string {
  if (typeof destino === 'string') return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${destino}, ${ciudad}`)}`;
  return `https://www.google.com/maps/dir/?api=1&destination=${destino.lat},${destino.lng}`;
}
