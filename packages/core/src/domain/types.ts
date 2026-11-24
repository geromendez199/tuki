// Importes en centavos enteros. Días: 0 = domingo … 6 = sábado (hora de Rafaela).
export type Centavos = number;
export type Entrega = 'envio' | 'retiro';
export type Actor = 'vecino' | 'comercio' | 'atencion';
export type Scenario = 'cena' | 'reclamo';

export interface Franja {
  dias: number[];
  desde: string; // HH:mm
  hasta: string; // HH:mm
}

export interface MenuItem {
  id: string;
  nombre: string;
  descripcion: string;
  precio: Centavos;
  vegetariano: boolean;
  porciones: number;
  disponible: boolean;
}

export interface Local {
  id: string;
  nombre: string;
  rubro: string;
  barrio: string;
  referencia: string;
  horario: Franja[];
  barriosEnvio: string[];
  envio: Centavos;
  demora: { min: number; max: number };
  puntoRetiro: string;
  menu: MenuItem[];
  fuente: string;
  verificadoEl: string;
}

export interface LineaBase {
  itemId: string;
  cantidad: number;
}

export interface PropuestaBase {
  id: string;
  localId: string;
  lineas: LineaBase[];
}

export interface CriteriosCena {
  personas: number;
  presupuesto: Centavos;
  vegetariano: boolean;
  entrega: Entrega;
  esperaMax: number;
  barrio: string;
}

export interface LineaEvaluada {
  itemId: string;
  nombre: string;
  cantidad: number;
  precio: Centavos;
  subtotal: Centavos;
}

export interface Totales {
  lineas: LineaEvaluada[];
  comida: Centavos;
  envio: Centavos;
  propina: Centavos;
  total: Centavos;
  porciones: number;
  tieneVegetariano: boolean;
  disponible: boolean;
  cubreBarrio: boolean;
}

export interface Evaluacion extends Totales {
  propuestaId: string;
  localId: string;
  localNombre: string;
  demora: { min: number; max: number };
  cumple: boolean;
  motivos: string[];
  excedePresupuesto: Centavos;
  excedeEspera: number;
}

export interface CartLine {
  itemId: string;
  cantidad: number;
}

export interface Carrito {
  localId: string;
  propuestaId: string;
  lineas: CartLine[];
  entrega: Entrega;
  barrio: string;
  propina: Centavos;
}

export interface Evento {
  at: string;
  autor: string;
  texto: string;
}

export type EstadoPedido =
  | 'confirmado'
  | 'preparacion'
  | 'listo_reparto'
  | 'en_camino'
  | 'entregado'
  | 'listo_retiro'
  | 'retirado';

export interface LineaPedido {
  itemId: string;
  nombre: string;
  cantidad: number;
  precio: Centavos;
  subtotal: Centavos;
}

export interface Pedido {
  id: string;
  intentoId: string;
  localId: string;
  localNombre: string;
  creadoEn: string;
  entrega: Entrega;
  barrio: string;
  puntoRetiro: string;
  lineas: LineaPedido[];
  comida: Centavos;
  envio: Centavos;
  propina: Centavos;
  total: Centavos;
  demora: { min: number; max: number };
  ventana: { desde: string; hasta: string };
  pago: { id: string; monto: Centavos; estado: 'aprobado'; medio: string };
  estado: EstadoPedido;
  eventos: Evento[];
}

export type TipoSolucion = 'reposicion' | 'reintegro';
export type EstadoCaso =
  | 'abierto'
  | 'en_atencion'
  | 'reposicion_prometida'
  | 'reintegro_solicitado'
  | 'resuelto';

export interface ItemReclamado {
  itemId: string;
  nombre: string;
  cantidad: number;
  subtotal: Centavos;
}

export interface Solucion {
  tipo: TipoSolucion;
  monto: Centavos;
  aplicadaEn: string;
  pagoId: string;
  acreditadoEn?: string;
}

export interface Caso {
  id: string;
  pedidoId: string;
  creadoEn: string;
  estado: EstadoCaso;
  motivo: 'faltante';
  items: ItemReclamado[];
  explicacion: string;
  solicitud: TipoSolucion;
  solucion?: Solucion;
  operador?: { nombre: string; rol: string };
  proximaActualizacion?: string;
  eventos: Evento[];
}

export interface OpsState {
  seq: number;
  scenario: Scenario;
  clockOffset: number;
  actor: Actor;
  cart: Carrito | null;
  criterios: CriteriosCena;
  pedidos: Pedido[];
  casos: Caso[];
}
