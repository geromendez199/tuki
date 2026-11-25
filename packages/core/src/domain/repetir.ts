// Repetir un pedido anterior (requisito 031). Solo vuelve al carrito lo que sigue en la carta y disponible.
// Precios y totales los recalcula el servidor al confirmar: acá no se reutiliza ningún importe viejo.
import type { CartLine, MenuItem } from './types';

export function lineasParaRepetir(
  anteriores: { itemId: string; nombre: string; cantidad: number }[],
  menu: Pick<MenuItem, 'id' | 'disponible'>[],
): { lineas: CartLine[]; faltantes: string[] } {
  const lineas: CartLine[] = [];
  const faltantes: string[] = [];
  for (const l of anteriores) {
    const item = menu.find((m) => m.id === l.itemId);
    if (item && item.disponible && l.cantidad > 0) lineas.push({ itemId: l.itemId, cantidad: l.cantidad });
    else faltantes.push(l.nombre);
  }
  return { lineas, faltantes };
}
