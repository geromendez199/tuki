// Pedido de un solo local: agregar, cambiar y quitar productos desde la ficha o el detalle de un plato.
import type { CartLine, Local } from '../domain/types';
import { useCarrito } from './carrito';

export type ResultadoFijar = 'ok' | 'otro_local';

export function usePedidoLocal(local: Local | undefined) {
  const { carrito, criterios, elegir, actualizar } = useCarrito();
  const deEsteLocal = local && carrito?.localId === local.id ? carrito : null;
  // Si hay un pedido armado en otro local, no se mezclan: la pantalla debe pedir confirmación.
  const otroLocalId = carrito && local && carrito.localId !== local.id && carrito.lineas.some((l) => l.cantidad > 0) ? carrito.localId : null;

  const cantidadDe = (itemId: string) => deEsteLocal?.lineas.find((l) => l.itemId === itemId)?.cantidad ?? 0;

  const fijar = (itemId: string, cantidad: number): ResultadoFijar => {
    if (!local) return 'ok';
    if (otroLocalId && !deEsteLocal) return 'otro_local';
    if (!deEsteLocal) {
      elegir({ localId: local.id, lineas: [{ itemId, cantidad }], entrega: criterios.entrega, barrio: criterios.barrio, direccion: '', referencia: '', propina: 0 });
      return 'ok';
    }
    const resto = deEsteLocal.lineas.filter((l) => l.itemId !== itemId);
    const lineas: CartLine[] = cantidad > 0 ? [...resto, { itemId, cantidad }] : resto;
    actualizar({ lineas });
    return 'ok';
  };

  // Reemplaza el pedido de otro local por uno nuevo de este local.
  const empezarAca = (itemId: string) => {
    if (!local) return;
    elegir({ localId: local.id, lineas: [{ itemId, cantidad: 1 }], entrega: criterios.entrega, barrio: criterios.barrio, direccion: '', referencia: '', propina: 0 });
  };

  return { deEsteLocal, otroLocalId, cantidadDe, fijar, empezarAca };
}
