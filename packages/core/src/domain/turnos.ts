// Montos en centavos enteros (nunca flotantes).
type Centavos = number;

// Espejo de las reglas que ya aplica el servidor. El cliente solo las usa para
// mostrar; la autoridad sigue siendo la base (EXCLUDE + funciones security definer).

export type EstadoReserva = 'hold' | 'pending_payment' | 'confirmed' | 'completed' | 'cancelled' | 'no_show';

export const ESTADOS_ACTIVOS: readonly EstadoReserva[] = ['hold', 'pending_payment', 'confirmed', 'completed'];

export const ETIQUETA_ESTADO: Record<EstadoReserva, string> = {
  hold: 'En reserva',
  pending_payment: 'Esperando seña',
  confirmed: 'Confirmada',
  completed: 'Completada',
  cancelled: 'Cancelada',
  no_show: 'No se presentó',
};

export interface Franja {
  inicia: Date;
  termina: Date;
}

/** Intervalos semiabiertos [inicia, termina): dos turnos que se tocan en un borde no se solapan. */
export function seSolapan(a: Franja, b: Franja): boolean {
  return a.inicia.getTime() < b.termina.getTime() && b.inicia.getTime() < a.termina.getTime();
}

export function duracionMinutos(f: Franja): number {
  return Math.round((f.termina.getTime() - f.inicia.getTime()) / 60_000);
}

/**
 * Seña en centavos. Misma fórmula que public.crear_reserva / registrar_sena:
 * (precio * porcentaje) / 100 con división entera (se redondea hacia abajo).
 */
export function senaCentavos(precio: Centavos, porcentaje: number): Centavos {
  if (!Number.isInteger(porcentaje) || porcentaje < 0 || porcentaje > 100) {
    throw new RangeError('El porcentaje de seña tiene que ser un entero entre 0 y 100.');
  }
  if (!Number.isInteger(precio) || precio < 0) {
    throw new RangeError('El precio tiene que ser un entero de centavos, no negativo.');
  }
  return Math.floor((precio * porcentaje) / 100);
}

export interface ReservaParaVigencia {
  estado: EstadoReserva;
  expires_at: string | null;
}

/** Una reserva pendiente de seña sigue viva hasta su vencimiento; después el cron la expira. */
export function reservaPendienteVigente(r: ReservaParaVigencia, ahora: Date = new Date()): boolean {
  if (r.estado !== 'pending_payment' || !r.expires_at) return false;
  return new Date(r.expires_at).getTime() > ahora.getTime();
}

export function minutosParaVencer(r: ReservaParaVigencia, ahora: Date = new Date()): number {
  if (r.estado !== 'pending_payment' || !r.expires_at) return 0;
  const ms = new Date(r.expires_at).getTime() - ahora.getTime();
  return Math.max(0, Math.ceil(ms / 60_000));
}

/**
 * Grilla de inicios posibles para un día: desde `apertura` hasta que el turno
 * completo entre antes de `cierre` (minutos desde medianoche, 0..1440).
 */
export function grillaInicios(apertura: number, cierre: number, duracion: number, paso: number): number[] {
  if (paso <= 0 || duracion <= 0) throw new RangeError('Paso y duración tienen que ser positivos.');
  const out: number[] = [];
  for (let m = apertura; m + duracion <= cierre; m += paso) out.push(m);
  return out;
}
