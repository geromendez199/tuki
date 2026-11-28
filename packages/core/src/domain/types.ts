// Tipos de dominio compartidos por las apps. Importes en centavos enteros.
// Días: 0 = domingo … 6 = sábado, en hora de Rafaela (UTC-3).
export type Centavos = number;
export type Entrega = 'envio' | 'retiro';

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
  imagen?: string | null;
  categoria?: string | null;
  /** Talles que se eligen antes de sumar al pedido. Vacío = producto sin talle. */
  talles?: string[];
  /** Precio por talle (talle -> centavos). Si falta un talle, vale `precio`. */
  preciosTalle?: Record<string, Centavos>;
  /** Talles sin stock: se ven, pero no se pueden elegir. */
  tallesAgotados?: string[];
  /** Local al que pertenece (lo llena la búsqueda y las consultas por producto). */
  localId?: string;
}

export interface Contacto {
  titulo: string;
  tipo: 'telefono' | 'whatsapp' | 'web';
  valor: string;
  texto: string;
}

export interface Servicio {
  id: string;
  nombre: string;
  descripcion: string;
  duracionMin: number;
  precio: Centavos | null;
  activo: boolean;
}

export interface Turno {
  id: string;
  servicioId: string;
  localId: string;
  inicio: string; // ISO
  fin: string; // ISO
  estado: 'reservado' | 'cancelado';
  servicioNombre: string;
  localNombre: string;
}

export interface Local {
  id: string;
  nombre: string;
  rubro: string;
  barrio: string;
  referencia: string;
  ficticio: boolean;
  horario: Franja[];
  /** Si el comercio pausó los pedidos, hasta cuándo. */
  pausadoHasta?: string | null;
  envioPropio?: boolean;
  barriosEnvio: string[];
  envio: Centavos;
  demora: { min: number; max: number };
  puntoRetiro: string;
  ubicacion?: { lat: number; lng: number } | null;
  logo?: string | null;
  /** El logo es un círculo: se muestra recortado, sin recuadro. */
  logoRedondo?: boolean;
  /** false: el negocio no toma turnos online; los servicios se consultan por WhatsApp. */
  reservaTurnos?: boolean;
  contactos?: Contacto[];
  servicios?: Servicio[];
  /** Carta completa solo cuando se pidió (ficha, carrito, plato). En el catálogo viene vacía. */
  menu: MenuItem[];
  /** Cantidad de productos del local (sin cargar la carta). */
  productosTotal?: number;
  fotoDestacada?: string | null;
  /** Tabla de talles del local (se muestra junto al selector). */
  guiaTalles?: GuiaTalles | null;
  fuente: string;
  verificadoEl: string;
}

export interface GuiaTalles {
  titulo?: string;
  columnas: string[];
  filas: string[][];
}

export interface LineaBase {
  itemId: string;
  cantidad: number;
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
  talle?: string;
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

export interface CartLine {
  itemId: string;
  cantidad: number;
  talle?: string;
}

export interface Carrito {
  localId: string;
  lineas: CartLine[];
  entrega: Entrega;
  barrio: string;
  direccion: string;
  referencia: string;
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
  | 'retirado'
  | 'cancelado';

export interface LineaPedido {
  itemId: string;
  nombre: string;
  talle?: string;
  cantidad: number;
  precio: Centavos;
  subtotal: Centavos;
}

export interface Pedido {
  envioPropio?: boolean;
  id: string;
  localId: string;
  localNombre: string;
  creadoEn: string;
  actualizadoEn: string;
  entrega: Entrega;
  barrio: string;
  puntoRetiro: string;
  direccion: string | null;
  referencia: string | null;
  lineas: LineaPedido[];
  comida: Centavos;
  envio: Centavos;
  propina: Centavos;
  /** Descuento por cupón ya aplicado en `total`. */
  descuento: Centavos;
  /** Tarifa de servicio ya incluida en `total`. */
  servicio: Centavos;
  /** Multiplicador del envío por lluvia (1 = sin recargo). */
  recargoLluvia: number;
  total: Centavos;
  demora: { min: number; max: number };
  ventana: { desde: string; hasta: string };
  pago: { id: string; estado: 'pendiente' | 'cobrado'; medio: 'efectivo' };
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
  acreditadoEn: string | null;
  devueltoPor: string | null;
}

export interface Caso {
  id: string;
  pedidoId: string;
  creadoEn: string;
  estado: EstadoCaso;
  items: ItemReclamado[];
  explicacion: string;
  solicitud: TipoSolucion;
  solucion: Solucion | null;
  operador: { nombre: string; rol: string } | null;
  proximaActualizacion: string | null;
  eventos: Evento[];
}

export interface Roles {
  operador: boolean;
  locales: { id: string; nombre: string; rol?: 'encargado' | 'staff' }[];
}
