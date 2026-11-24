// Datos de prueba ficticios. Las referencias geográficas son reales (Paseos de Rafaela);
// los comercios, precios, horarios y atención son ficticios.
import { pesos } from './money';
import type { Local, OpsState, PropuestaBase, CriteriosCena } from './types';

export const ZONAS = ['Centro', 'Norte', 'Oeste'] as const;

// Atención local de Tuki (simulada): lunes a sábado de 9 a 21.
export const ATENCION = { nombre: 'Lucía · Atención de prueba', rol: 'Atención local Tuki (simulada)' };
export const ATENCION_HORARIO = [{ dias: [1, 2, 3, 4, 5, 6], desde: '09:00', hasta: '21:00' }];

export const DIRECCIONES_EJEMPLO = [
  { id: 'dir-centro', etiqueta: 'Casa de prueba · Av. Demo 1234', barrio: 'Centro' },
  { id: 'dir-norte', etiqueta: 'Trabajo de prueba · Calle Demo 567', barrio: 'Norte' },
  { id: 'dir-oeste', etiqueta: 'Amigo de prueba · Calle Demo 89', barrio: 'Oeste' },
] as const;

const CENA_HORARIO = [{ dias: [0, 1, 2, 3, 4, 5, 6], desde: '12:00', hasta: '23:30' }];

export const LOCALES: Local[] = [
  {
    id: 'loc-roca',
    nombre: 'Pizzería Demo Roca',
    rubro: 'Comida preparada',
    barrio: 'Centro',
    referencia: 'Sobre Paseo Roca (ficticia)',
    horario: CENA_HORARIO,
    barriosEnvio: ['Centro', 'Norte'],
    envio: pesos(2000),
    demora: { min: 30, max: 40 },
    puntoRetiro: 'Mostrador · Paseo Roca (ficticio)',
    menu: [
      { id: 'piz-muzza-2', nombre: 'Pizza muzzarella para dos', descripcion: 'Masa a la piedra · 2 porciones', precio: pesos(18000), vegetariano: true, porciones: 2, disponible: true },
      { id: 'tar-veg-1', nombre: 'Tarta individual vegetariana', descripcion: 'Espinaca y queso · 1 porción', precio: pesos(8000), vegetariano: true, porciones: 1, disponible: true },
      { id: 'piz-lomo-2', nombre: 'Pizza de lomo para dos', descripcion: 'Lomo, morrón y aceitunas · 2 porciones', precio: pesos(21000), vegetariano: false, porciones: 2, disponible: true },
    ],
    fuente: 'Carta de prueba ficticia',
    verificadoEl: '2026-11-20',
  },
  {
    id: 'loc-yrigoyen',
    nombre: 'Cocina Demo Yrigoyen',
    rubro: 'Comida preparada',
    barrio: 'Centro',
    referencia: 'Paseo Yrigoyen (ficticia)',
    horario: CENA_HORARIO,
    barriosEnvio: ['Centro'],
    envio: pesos(4000),
    demora: { min: 30, max: 40 },
    puntoRetiro: 'Local · Paseo Yrigoyen (ficticio)',
    menu: [
      { id: 'nok-2', nombre: 'Ñoquis para dos', descripcion: 'Con salsa de tomate · 2 porciones', precio: pesos(17000), vegetariano: true, porciones: 2, disponible: true },
      { id: 'tar-yri-1', nombre: 'Tarta de verdura individual', descripcion: 'Zapallito y cebolla · 1 porción', precio: pesos(10000), vegetariano: true, porciones: 1, disponible: true },
    ],
    fuente: 'Carta de prueba ficticia',
    verificadoEl: '2026-11-20',
  },
  {
    id: 'loc-oeste',
    nombre: 'Rotisería Demo Oeste',
    rubro: 'Comida preparada',
    barrio: 'Oeste',
    referencia: 'Comercial Oeste (ficticia)',
    horario: CENA_HORARIO,
    barriosEnvio: ['Oeste', 'Centro'],
    envio: pesos(2000),
    demora: { min: 55, max: 65 },
    puntoRetiro: 'Mostrador · Comercial Oeste (ficticio)',
    menu: [
      { id: 'rot-pollo-3', nombre: 'Pollo al horno para tres', descripcion: '3 porciones', precio: pesos(20000), vegetariano: false, porciones: 3, disponible: true },
      { id: 'tar-oes-1', nombre: 'Tarta vegetariana individual', descripcion: '1 porción', precio: pesos(6000), vegetariano: true, porciones: 1, disponible: true },
    ],
    fuente: 'Carta de prueba ficticia',
    verificadoEl: '2026-11-20',
  },
  {
    id: 'loc-libreria-roca',
    nombre: 'Librería Demo Roca',
    rubro: 'Libros, regalos e infancias',
    barrio: 'Centro',
    referencia: 'Sobre Paseo Roca (ficticia)',
    horario: [
      { dias: [1, 2, 3, 4, 5], desde: '09:00', hasta: '13:00' },
      { dias: [1, 2, 3, 4, 5], desde: '17:00', hasta: '21:00' },
      { dias: [6], desde: '09:00', hasta: '13:00' },
    ],
    barriosEnvio: ['Centro', 'Norte'],
    envio: pesos(1500),
    demora: { min: 60, max: 90 },
    puntoRetiro: 'Mostrador · Paseo Roca (ficticio)',
    menu: [
      { id: 'lib-cuad-a4', nombre: 'Cuaderno A4 rayado', descripcion: '80 hojas · tapa dura', precio: pesos(1500), vegetariano: false, porciones: 1, disponible: true },
      { id: 'lib-lapi-gel', nombre: 'Lapicera gel negra', descripcion: 'Trazo 0,5 mm', precio: pesos(800), vegetariano: false, porciones: 1, disponible: true },
      { id: 'lib-regalo-papel', nombre: 'Papel de regalo (pliego)', descripcion: 'Diseño de temporada', precio: pesos(400), vegetariano: false, porciones: 1, disponible: false },
    ],
    fuente: 'Catálogo de prueba ficticio',
    verificadoEl: '2026-11-24',
  },
];

export const PROPUESTAS: PropuestaBase[] = [
  { id: 'prop-roca', localId: 'loc-roca', lineas: [{ itemId: 'piz-muzza-2', cantidad: 1 }, { itemId: 'tar-veg-1', cantidad: 1 }] },
  { id: 'prop-yrigoyen', localId: 'loc-yrigoyen', lineas: [{ itemId: 'nok-2', cantidad: 1 }, { itemId: 'tar-yri-1', cantidad: 1 }] },
  { id: 'prop-oeste', localId: 'loc-oeste', lineas: [{ itemId: 'rot-pollo-3', cantidad: 1 }, { itemId: 'tar-oes-1', cantidad: 1 }] },
];

export const CRITERIOS_INICIALES: CriteriosCena = {
  personas: 3,
  presupuesto: pesos(30000),
  vegetariano: true,
  entrega: 'envio',
  esperaMax: 45,
  barrio: 'Centro',
};

export const CLAIM_ITEM_ID = 'tar-veg-1';
export const CLAIM_LOCAL_ID = 'loc-roca';

// Escenario de reclamo: pedido ya entregado al que le falta la tarta.
const ESCENARIO_RECLAMO_PEDIDO_ID = 'PED-0001';

export function estadoInicial(scenario: OpsState['scenario'] = 'cena'): OpsState {
  const base: OpsState = {
    seq: 0,
    scenario,
    clockOffset: 0,
    actor: 'vecino',
    cart: null,
    criterios: CRITERIOS_INICIALES,
    pedidos: [],
    casos: [],
  };
  if (scenario !== 'reclamo') return base;
  const local = LOCALES.find((l) => l.id === CLAIM_LOCAL_ID)!;
  const pedido = {
    id: ESCENARIO_RECLAMO_PEDIDO_ID,
    intentoId: 'INT-0001',
    localId: local.id,
    localNombre: local.nombre,
    creadoEn: '2026-11-27T19:10:00-03:00',
    entrega: 'envio' as const,
    barrio: 'Centro',
    puntoRetiro: local.puntoRetiro,
    lineas: [
      { itemId: 'piz-muzza-2', nombre: 'Pizza muzzarella para dos', cantidad: 1, precio: pesos(18000), subtotal: pesos(18000) },
      { itemId: CLAIM_ITEM_ID, nombre: 'Tarta individual vegetariana', cantidad: 1, precio: pesos(8000), subtotal: pesos(8000) },
    ],
    comida: pesos(26000),
    envio: pesos(2000),
    propina: 0,
    total: pesos(28000),
    demora: local.demora,
    ventana: { desde: '19:40', hasta: '19:50' },
    pago: { id: 'PAG-0001', monto: pesos(28000), estado: 'aprobado' as const, medio: 'Medio de prueba' },
    estado: 'entregado' as const,
    eventos: [
      { at: '2026-11-27T19:10:00-03:00', autor: 'Tuki', texto: 'Pago de prueba aprobado · $28.000' },
      { at: '2026-11-27T19:12:00-03:00', autor: 'Pizzería Demo Roca', texto: 'Pedido recibido' },
      { at: '2026-11-27T19:25:00-03:00', autor: 'Pizzería Demo Roca', texto: 'En preparación' },
      { at: '2026-11-27T19:38:00-03:00', autor: 'Repartidor de prueba', texto: 'En camino' },
      { at: '2026-11-27T19:48:00-03:00', autor: 'Repartidor de prueba', texto: 'Entregado' },
    ],
  };
  return { ...base, seq: 1, scenario, pedidos: [pedido], clockOffset: 0 };
}
