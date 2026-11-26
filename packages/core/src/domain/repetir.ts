// Repetir un pedido anterior (requisito 031). Solo vuelve al carrito lo que sigue en la carta y disponible.
// Precios y totales los recalcula el servidor al confirmar: acá no se reutiliza ningún importe viejo.
import type { CartLine, MenuItem } from './types';

export function lineasParaRepetir(
  anteriores: { itemId: string; nombre: string; cantidad: number; talle?: string }[],
  menu: Pick<MenuItem, 'id' | 'disponible'>[],
): { lineas: CartLine[]; faltantes: string[] } {
  const lineas: CartLine[] = [];
  const faltantes: string[] = [];
  for (const l of anteriores) {
    const item = menu.find((m) => m.id === l.itemId);
    if (item && item.disponible && l.cantidad > 0) lineas.push(l.talle ? { itemId: l.itemId, cantidad: l.cantidad, talle: l.talle } : { itemId: l.itemId, cantidad: l.cantidad });
    else faltantes.push(l.nombre);
  }
  return { lineas, faltantes };
}

export interface OpcionRepetir {
  pedidoId: string;
  localId: string;
  localNombre: string;
  actualizadoEn: string;
  entrega: 'envio' | 'retiro';
  barrio: string;
  direccion: string | null;
  referencia: string | null;
  lineas: CartLine[];
  faltantes: string[];
}

/** Hasta `max` pedidos para repetir desde Inicio: el último entregado o retirado de cada local que sigue en Tuki y
 *  tiene al menos un producto disponible. Más reciente primero. */
export function pedidosParaRepetir(
  pedidos: { id: string; localId: string; localNombre: string; estado: string; actualizadoEn: string; entrega: 'envio' | 'retiro'; barrio: string; direccion: string | null; referencia: string | null; lineas: { itemId: string; nombre: string; cantidad: number }[] }[],
  locales: { id: string; menu: Pick<MenuItem, 'id' | 'disponible'>[] }[],
  max = 6,
): OpcionRepetir[] {
  const vistos = new Set<string>();
  const out: OpcionRepetir[] = [];
  for (const p of [...pedidos].sort((a, b) => b.actualizadoEn.localeCompare(a.actualizadoEn))) {
    if ((p.estado !== 'entregado' && p.estado !== 'retirado') || vistos.has(p.localId)) continue;
    const local = locales.find((l) => l.id === p.localId);
    if (!local) continue;
    vistos.add(p.localId);
    const { lineas, faltantes } = lineasParaRepetir(p.lineas, local.menu);
    if (lineas.length === 0) continue;
    out.push({ pedidoId: p.id, localId: p.localId, localNombre: p.localNombre, actualizadoEn: p.actualizadoEn, entrega: p.entrega, barrio: p.barrio, direccion: p.direccion, referencia: p.referencia, lineas, faltantes });
    if (out.length >= max) break;
  }
  return out;
}

/** "Hoy", "Ayer" o "Hace 5 días", contando días de calendario en Rafaela. */
export function textoHace(iso: string, ahora: Date = new Date()): string {
  const dia = (d: Date) => new Date(d.getTime() - 3 * 3600_000).toISOString().slice(0, 10);
  const n = Math.round((Date.parse(`${dia(ahora)}T00:00:00Z`) - Date.parse(`${dia(new Date(iso))}T00:00:00Z`)) / 86_400_000);
  if (n <= 0) return 'Hoy';
  if (n === 1) return 'Ayer';
  return `Hace ${n} días`;
}
