// Estado inicial de demo del comercio: un pedido entregado con reclamo posible,
// un pedido de Cocina Demo Yrigoyen en preparación y un retiro confirmado en Pizzería Demo Roca.
import { estadoInicial } from '@tuki/core/src/domain/catalog';
import { reducir } from '@tuki/core/src/domain/operaciones';
import type { OpsState } from '@tuki/core/src/domain/types';

export function estadoComercioInicial(): OpsState {
  let s = estadoInicial('reclamo');
  s = reducir(s, {
    tipo: 'ELEGIR_CARRITO',
    carrito: {
      localId: 'loc-yrigoyen',
      propuestaId: 'prop-yrigoyen',
      lineas: [
        { itemId: 'nok-2', cantidad: 1 },
        { itemId: 'tar-yri-1', cantidad: 1 },
      ],
      entrega: 'envio',
      barrio: 'Centro',
      propina: 0,
    },
  });
  s = reducir(s, { tipo: 'CONFIRMAR_CARRITO', intentoId: 'INT-DEMO-COMERCIO-1' });
  s = reducir(s, { tipo: 'AVANZAR_PEDIDO', pedidoId: 'PED-0002' });
  s = reducir(s, {
    tipo: 'ELEGIR_CARRITO',
    carrito: {
      localId: 'loc-roca',
      propuestaId: 'prop-roca',
      lineas: [
        { itemId: 'piz-muzza-2', cantidad: 1 },
        { itemId: 'tar-veg-1', cantidad: 1 },
      ],
      entrega: 'retiro',
      barrio: 'Centro',
      propina: 0,
    },
  });
  s = reducir(s, { tipo: 'CONFIRMAR_CARRITO', intentoId: 'INT-DEMO-COMERCIO-2' });
  return s;
}
