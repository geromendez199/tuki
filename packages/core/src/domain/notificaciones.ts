// Notificaciones dentro de la app. Pura. No hay avisos push: se ven al abrir Tuki (y al instante si ya está abierta).
export interface Notificacion { id: string; tipo: string; titulo: string; texto: string | null; pedido_id: string | null; creada_en: string; leida_en: string | null }

export const sinLeer = (n: Notificacion[]) => n.filter((x) => x.leida_en === null).length;
/** "Hace 5 min", "Hace 3 h", "Ayer", "lun 23/11". */
export function textoCuando(iso: string, ahora: Date = new Date()): string {
  const min = Math.floor((ahora.getTime() - new Date(iso).getTime()) / 60_000);
  if (min < 1) return 'Recién';
  if (min < 60) return `Hace ${min} min`;
  if (min < 24 * 60) return `Hace ${Math.floor(min / 60)} h`;
  const dias = Math.floor(min / (24 * 60));
  return dias === 1 ? 'Ayer' : `Hace ${dias} días`;
}
/** A dónde lleva tocar una notificación. Comercio ve sus pedidos; el cliente, el detalle; los cupones, Mis cupones. */
export function destinoNotificacion(n: Pick<Notificacion, 'tipo' | 'pedido_id'>): string {
  if (n.tipo === 'pedido_nuevo' || n.tipo === 'pedido_cancelado') return '/comercio';
  if (n.tipo === 'cupon') return '/cupones';
  if (n.tipo === 'caso_resuelto') return '/ayuda';
  return n.pedido_id ? `/pedido/${n.pedido_id}` : '/actividad';
}
export const etiquetaCampana = (cant: number) => (cant === 0 ? 'Notificaciones' : `Notificaciones, ${cant} ${cant === 1 ? 'sin leer' : 'sin leer'}`);
