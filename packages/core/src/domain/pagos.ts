// Traducción de lo que informa Mercado Pago al vocabulario de la base (payments.estado, dinero en centavos).

export type EstadoPagoBase = 'pendiente' | 'aprobado' | 'rechazado' | 'reembolsado';

/** Estados de Mercado Pago → estados de payments. Lo desconocido queda 'pendiente': nunca confirma una reserva. */
export function estadoPagoDesdeMercadoPago(status: unknown): EstadoPagoBase {
  switch (status) {
    case 'approved':
      return 'aprobado';
    case 'rejected':
    case 'cancelled':
      return 'rechazado';
    case 'refunded':
    case 'charged_back':
      return 'reembolsado';
    default:
      return 'pendiente';
  }
}

/** Monto decimal de la API (p. ej. 1500.5) → centavos enteros. Devuelve null si no es un monto válido. */
export function centavosDesdeMonto(monto: unknown): number | null {
  if (typeof monto !== 'number' || !Number.isFinite(monto) || monto < 0) return null;
  return Math.round(monto * 100);
}
