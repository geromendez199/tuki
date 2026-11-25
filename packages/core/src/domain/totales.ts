// Totales para mostrar antes de confirmar. El servidor recalcula todo al crear el pedido (public.crear_pedido).
import type { CartLine, Entrega, Local, LineaEvaluada, Totales } from './types';

export function calcularTotales(
  local: Local,
  lineas: CartLine[],
  opciones: { entrega: Entrega; barrio: string; propina: number },
): Totales {
  const detalle: LineaEvaluada[] = [];
  let disponible = true;
  let porciones = 0;
  let tieneVegetariano = false;
  for (const l of lineas) {
    if (l.cantidad <= 0) continue;
    const item = local.menu.find((m) => m.id === l.itemId);
    if (!item) {
      disponible = false;
      continue;
    }
    if (!item.disponible) disponible = false;
    if (item.vegetariano) tieneVegetariano = true;
    porciones += item.porciones * l.cantidad;
    detalle.push({ itemId: item.id, nombre: item.nombre, cantidad: l.cantidad, precio: item.precio, subtotal: item.precio * l.cantidad });
  }
  const comida = detalle.reduce((acc, l) => acc + l.subtotal, 0);
  const envio = opciones.entrega === 'retiro' ? 0 : local.envio;
  const cubreBarrio = opciones.entrega === 'retiro' || local.barriosEnvio.includes(opciones.barrio);
  return {
    lineas: detalle,
    comida,
    envio,
    propina: opciones.propina,
    total: comida + envio + opciones.propina,
    porciones,
    tieneVegetariano,
    disponible,
    cubreBarrio,
  };
}
