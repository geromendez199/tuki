// Calificaciones de pedidos: validación y textos. Pura. El servidor valida de nuevo y permite una sola calificación por pedido.
import type { Pedido } from './types';

export interface CalificacionMia { pedido: string; comercio: number | null; repartidor: number | null }
export interface CalificacionComercio { pedido: string; estrellas: number; comentario: string | null; fecha: string }
export interface ResumenCalificaciones { cantidad: number; promedio: number | null; bajas: number; una_estrella: number; recientes: CalificacionComercio[] }

export const MAX_COMENTARIO = 500;
export const ETIQUETA_ESTRELLAS: Record<number, string> = { 1: 'Muy mal', 2: 'Mal', 3: 'Regular', 4: 'Bien', 5: 'Muy bien' };

export function calificacionValida(v: number | null): v is number {
  return v !== null && Number.isInteger(v) && v >= 1 && v <= 5;
}
/** Se puede enviar con el comercio calificado; el repartidor es opcional y solo en envíos. */
export function puedeEnviarCalificacion(comercio: number | null, repartidor: number | null, comentario: string): boolean {
  return calificacionValida(comercio) && (repartidor === null || calificacionValida(repartidor)) && comentario.length <= MAX_COMENTARIO;
}
/** Último pedido cerrado con éxito, de los últimos 7 días, que todavía no calificó. */
export function pedidoParaCalificar(pedidos: Pedido[], calificados: CalificacionMia[], ahora: Date = new Date()): Pedido | null {
  const hechos = new Set(calificados.map((c) => c.pedido));
  const limite = ahora.getTime() - 7 * 24 * 3600_000;
  return (
    [...pedidos]
      .filter((p) => (p.estado === 'entregado' || p.estado === 'retirado') && !hechos.has(p.id) && new Date(p.actualizadoEn).getTime() >= limite)
      .sort((a, b) => b.actualizadoEn.localeCompare(a.actualizadoEn))[0] ?? null
  );
}
export const textoPromedio = (p: number | null) => (p === null ? 'Sin calificaciones' : `${String(p).replace('.', ',')} de 5`);
