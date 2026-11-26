// Pedido de un solo local: agregar, cambiar y quitar productos desde la ficha o el detalle de un plato.
import type { CartLine, Local } from '../domain/types';
import { useCarrito } from './carrito';

export type ResultadoFijar = 'ok' | 'otro_local';

export function usePedidoLocal(local: Local | undefined) {
  const { carrito, elegir, actualizar } = useCarrito();
  const deEsteLocal = local && carrito?.localId === local.id ? carrito : null;
  // Si hay un pedido armado en otro local, no se mezclan: la pantalla debe pedir confirmación.
  const otroLocalId = carrito && local && carrito.localId !== local.id && carrito.lineas.some((l) => l.cantidad > 0) ? carrito.localId : null;

  // Un producto puede estar en varios talles: la cantidad total suma todas sus líneas.
  const cantidadDe = (itemId: string) => deEsteLocal?.lineas.filter((l) => l.itemId === itemId).reduce((a, l) => a + l.cantidad, 0) ?? 0;

  // Clave de línea: producto + talle. Cambiar la cantidad de un talle no toca los otros.
  const claveDe = (l: { itemId: string; talle?: string }) => `${l.itemId}|${l.talle ?? ''}`;

  const fijar = (itemId: string, cantidad: number, talle?: string): ResultadoFijar => {
    if (!local) return 'ok';
    if (otroLocalId && !deEsteLocal) return 'otro_local';
    const linea: CartLine = talle ? { itemId, cantidad, talle } : { itemId, cantidad };
    if (!deEsteLocal) {
      elegir({ localId: local.id, lineas: [linea], entrega: 'retiro', barrio: '', direccion: '', referencia: '', propina: 0 });
      return 'ok';
    }
    const clave = claveDe(linea);
    const resto = deEsteLocal.lineas.filter((l) => claveDe(l) !== clave);
    const lineas: CartLine[] = cantidad > 0 ? [...resto, linea] : resto;
    actualizar({ lineas });
    return 'ok';
  };

  // Reemplaza el pedido de otro local por uno nuevo de este local.
  const empezarAca = (itemId: string, talle?: string) => {
    if (!local) return;
    elegir({ localId: local.id, lineas: [talle ? { itemId, cantidad: 1, talle } : { itemId, cantidad: 1 }], entrega: 'retiro', barrio: '', direccion: '', referencia: '', propina: 0 });
  };

  return { deEsteLocal, otroLocalId, cantidadDe, fijar, empezarAca };
}
