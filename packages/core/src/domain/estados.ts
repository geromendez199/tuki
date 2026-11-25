// Estados y etiquetas de pedidos y reclamos. Espejo de las transiciones que valida el servidor
// (public.avanzar_pedido); el cliente las usa solo para mostrar y para pedir el siguiente paso.
import type { Entrega, EstadoCaso, EstadoPedido, Pedido } from './types';

const PASOS_ENVIO: EstadoPedido[] = ['confirmado', 'preparacion', 'listo_reparto', 'en_camino', 'entregado'];
const PASOS_RETIRO: EstadoPedido[] = ['confirmado', 'preparacion', 'listo_retiro', 'retirado'];

export const ETIQUETA_ESTADO: Record<EstadoPedido, string> = {
  confirmado: 'Pedido confirmado',
  preparacion: 'En preparación',
  listo_reparto: 'Listo, esperando repartidor',
  en_camino: 'En camino',
  entregado: 'Entregado',
  listo_retiro: 'Listo para retirar',
  retirado: 'Retirado',
  cancelado: 'Pedido cancelado',
};

// Verbo para el botón del local: "Empezar a preparar", "Marcar listo"…
export const ACCION_LOCAL: Record<EstadoPedido, string> = {
  confirmado: 'Confirmar recepción',
  preparacion: 'Empezar a preparar',
  listo_reparto: 'Marcar listo para reparto',
  en_camino: 'Salió a reparto',
  entregado: 'Marcar entregado',
  listo_retiro: 'Marcar listo para retirar',
  retirado: 'Marcar retirado',
  cancelado: '',
};

export const ETIQUETA_CASO: Record<EstadoCaso, string> = {
  abierto: 'Reclamo recibido',
  en_atencion: 'En atención',
  reposicion_prometida: 'Reposición en camino',
  reintegro_solicitado: 'Reintegro aprobado',
  resuelto: 'Resuelto',
};

export function pasosPedido(entrega: Entrega): EstadoPedido[] {
  return entrega === 'retiro' ? PASOS_RETIRO : PASOS_ENVIO;
}

export function siguientePaso(p: Pick<Pedido, 'estado' | 'entrega'>): EstadoPedido | null {
  const pasos = pasosPedido(p.entrega);
  const i = pasos.indexOf(p.estado);
  return i >= 0 && i < pasos.length - 1 ? pasos[i + 1] : null;
}

/** Terminó su recorrido: entregado, retirado o cancelado. */
export function pedidoCerrado(p: Pick<Pedido, 'estado'>): boolean {
  return p.estado === 'entregado' || p.estado === 'retirado' || p.estado === 'cancelado';
}

export function pedidoCancelado(p: Pick<Pedido, 'estado'>): boolean {
  return p.estado === 'cancelado';
}

/** Llegó a manos del cliente: es lo que habilita a reclamar un faltante. */
export function pedidoEntregado(p: Pick<Pedido, 'estado'>): boolean {
  return p.estado === 'entregado' || p.estado === 'retirado';
}

export function progresoPedido(p: Pick<Pedido, 'estado' | 'entrega'>): number {
  const pasos = pasosPedido(p.entrega);
  return Math.max(0, pasos.indexOf(p.estado)) / (pasos.length - 1);
}
