// Arma la vista de un local con solo los productos que hacen falta (carrito, plato, pedido para repetir).
// El catálogo llega sin cartas; estos productos se piden por id y se acoplan al local que corresponde.
import type { Local, MenuItem } from './types';

/** Precio de una línea: el del talle elegido, o el general del producto. */
export function precioDeLinea(item: Pick<MenuItem, 'precio' | 'preciosTalle'>, talle?: string | null): number {
  if (talle && item.preciosTalle && talle in item.preciosTalle) return item.preciosTalle[talle];
  return item.precio;
}

const ORDEN_LETRAS = ['XXS', 'XS', 'S', 'SM', 'M', 'ME', 'L', 'LA', 'XL', 'XXL', 'XXXL'];

/** Ordena talles como se leen en una tienda: números de menor a mayor (30, 30.5, 31…, o 8A, 10A),
 *  después letras (XS, SM, ME, LA, XL, XXL) y al final el resto en el orden en que vinieron. */
export function ordenarTalles(talles: readonly string[]): string[] {
  const rango = (t: string): [number, number] => {
    const n = /^(\d+(?:\.\d+)?)/.exec(t);
    if (n) return [0, Number(n[1])];
    const i = ORDEN_LETRAS.indexOf(t.toUpperCase());
    if (i >= 0) return [1, i];
    return [2, 0];
  };
  return talles
    .map((t, i) => ({ t, i, r: rango(t) }))
    .sort((a, b) => a.r[0] - b.r[0] || a.r[1] - b.r[1] || a.i - b.i)
    .map((x) => x.t);
}

export function conMenu(local: Local, productos: MenuItem[]): Local {
  return { ...local, menu: productos.filter((p) => p.localId === local.id) };
}

/** Locales con la carta parcial que indique cada producto (para búsquedas y pedidos anteriores). */
export function localesConProductos(locales: Local[], productos: MenuItem[]): Local[] {
  const porLocal = new Map<string, MenuItem[]>();
  for (const p of productos) {
    if (!p.localId) continue;
    porLocal.set(p.localId, [...(porLocal.get(p.localId) ?? []), p]);
  }
  return locales.map((l) => ({ ...l, menu: porLocal.get(l.id) ?? [] }));
}
