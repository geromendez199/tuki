// Operación en vivo: tipos de la instantánea del servidor y cálculos puros para el tablero.
export interface LivePedido {
  id: string; estado: string; entrega: 'envio' | 'retiro'; barrio: string; local_id: string; local_nombre: string;
  lat: number | null; lng: number | null; cliente_lat: number | null; cliente_lng: number | null;
  repartidor_id: string | null; desde: string; total_centavos: number;
}
export interface LiveRepartidor {
  id: string; nombre: string; vehiculo: string; presencia: 'online_free' | 'online_busy' | 'offline';
  lat: number; lng: number; actualizado: string; parado_desde: string | null;
}
export interface LiveFlota { id: string; nombre: string; vehiculo: string; disponible: boolean; activas: number }
export interface LiveFuego { tipo: 'order_unaccepted_5m' | 'order_no_rider_10m' | 'rider_stopped_7m'; gravedad: 'high' | 'medium'; entidad: 'order' | 'rider'; id: string; desde: string; minutos: number }
export interface LiveSnapshot { generado: string; pedidos: LivePedido[]; repartidores: LiveRepartidor[]; flota: LiveFlota[]; fuegos: LiveFuego[] }

export const ETIQUETA_FUEGO: Record<LiveFuego['tipo'], string> = {
  order_unaccepted_5m: 'Pedido sin aceptar',
  order_no_rider_10m: 'Pedido sin repartidor',
  rider_stopped_7m: 'Repartidor detenido',
};

/** Pedidos en curso agrupados por estado, en el orden en que avanzan. */
export const ORDEN_ESTADOS = ['confirmado', 'preparacion', 'listo_reparto', 'listo_retiro', 'en_camino'] as const;
export function contarPorEstado(pedidos: LivePedido[]): Record<string, number> {
  const r: Record<string, number> = Object.fromEntries(ORDEN_ESTADOS.map((e) => [e, 0]));
  for (const p of pedidos) r[p.estado] = (r[p.estado] ?? 0) + 1;
  return r;
}

/** Repartidores a los que se puede reasignar un pedido: libres de cupo (menos de 3 en curso) y distintos del actual. Disponibles primero. */
export function candidatosReasignacion(flota: LiveFlota[], actual: string | null): LiveFlota[] {
  return flota
    .filter((f) => f.id !== actual && f.activas < 3)
    .sort((a, b) => Number(b.disponible) - Number(a.disponible) || a.activas - b.activas || a.nombre.localeCompare(b.nombre, 'es'));
}

export type Responsable = 'merchant' | 'rider' | 'customer' | 'platform';
export const RESPONSABLES: { valor: Responsable; texto: string }[] = [
  { valor: 'merchant', texto: 'Comercio' }, { valor: 'rider', texto: 'Repartidor' }, { valor: 'customer', texto: 'Cliente' }, { valor: 'platform', texto: 'Plataforma' },
];
/** Motivos de cancelación (los mismos códigos que valida el servidor) y el responsable que más se asocia a cada uno. */
export const MOTIVOS_CANCELACION: { codigo: string; texto: string; responsable: Responsable }[] = [
  { codigo: 'merchant_rejected', texto: 'El comercio no pudo tomarlo', responsable: 'merchant' },
  { codigo: 'merchant_closed', texto: 'El comercio está cerrado', responsable: 'merchant' },
  { codigo: 'no_rider', texto: 'No hay repartidor', responsable: 'platform' },
  { codigo: 'rider_unreachable', texto: 'El repartidor no puede completarlo', responsable: 'rider' },
  { codigo: 'customer_request', texto: 'Lo pidió el cliente', responsable: 'customer' },
  { codigo: 'platform_error', texto: 'Error de la plataforma', responsable: 'platform' },
  { codigo: 'fraud', texto: 'Sospecha de fraude', responsable: 'customer' },
  { codigo: 'other', texto: 'Otro motivo (con nota)', responsable: 'platform' },
];
/** Se puede cancelar con motivo y responsable; "otro" exige una nota. */
export function cancelacionValida(codigo: string | null, responsable: Responsable | null, nota: string): boolean {
  if (!codigo || !responsable) return false;
  return codigo !== 'other' || nota.trim().length >= 3;
}

/** Centro del mapa: promedio de los puntos conocidos; Rafaela si no hay ninguno. */
export const CENTRO_RAFAELA: [number, number] = [-61.4867, -31.2503];
export function centroDe(puntos: [number, number][]): [number, number] {
  if (puntos.length === 0) return CENTRO_RAFAELA;
  const [sx, sy] = puntos.reduce<[number, number]>((a, p) => [a[0] + p[0], a[1] + p[1]], [0, 0]);
  return [sx / puntos.length, sy / puntos.length];
}
