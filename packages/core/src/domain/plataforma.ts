// Interruptores, tarifas, despacho e integraciones: tipos de lo que devuelve el servidor y reglas puras del formulario.
export interface ReglaServicio { pct: number; minimo: number; maximo: number | null }
/** Lo que el carrito necesita saber de un comercio. Es solo vista previa: manda `crear_pedido`. */
export interface ConfigPedido { envio_domicilio: boolean; barrio_disponible: boolean; recargo_zona: number; efectivo: boolean; cupones: boolean; servicio: ReglaServicio | null; recargo_lluvia: number }

/** Tarifa de servicio en centavos: porcentaje de la comida entre un mínimo y un máximo (en pesos). */
export function tarifaServicio(comidaCentavos: number, r: ReglaServicio | null | undefined): number {
  if (!r) return 0;
  const base = Math.round((comidaCentavos * r.pct) / 100);
  return Math.min(Math.max(base, Math.round(r.minimo * 100)), r.maximo === null ? Number.MAX_SAFE_INTEGER : Math.round(r.maximo * 100));
}
export const envioConRecargo = (envioCentavos: number, multiplicador: number) => Math.round(envioCentavos * (multiplicador || 1));

export interface Flag { clave: string; descripcion: string; activo: boolean; corte: boolean; actualizado: string | null; excepciones: { comercio: string; nombre: string | null; activo: boolean }[] }
/** Interruptores que hoy cambian algo real en el servidor. Los demás se muestran como "sin efecto todavía". */
export const FLAGS_CON_EFECTO: Record<string, { texto: string; aviso?: string }> = {
  'payments.cash': { texto: 'Pagos en efectivo', aviso: 'Es el único medio de pago: apagarlo pausa todos los pedidos.' },
  'delivery.home': { texto: 'Envío a domicilio', aviso: 'Apagado, los clientes solo pueden retirar en el local.' },
  'coupons.enabled': { texto: 'Cupones y promociones' },
  'weather.rain_mode': { texto: 'Recargo por lluvia', aviso: 'Se activa a mano: no hay una API de clima conectada.' },
};

export interface Tarifas { servicio: ReglaServicio | null; lluvia_multiplicador: number | null; lluvia_activa: boolean }

export interface Despacho {
  version: number; is_active: boolean; initial_radius_m: number; radius_step_m: number; radius_expand_every_s: number; max_radius_m: number; offer_timeout_s: number;
  batching_enabled: boolean; batching_max_orders: number; batching_max_detour_m: number; rejection_penalty_score: number; rejection_cooldown_s: number; max_concurrent_per_rider: number; created_at: string;
}
export interface DespachoObtenido { activa: Despacho | null; historial: { version: number; creada: string; activa: boolean }[] }

export const LIMITES_DESPACHO: Record<string, { min: number; max: number; texto: string }> = {
  max_concurrent_per_rider: { min: 1, max: 10, texto: 'Entregas simultáneas por repartidor' },
  initial_radius_m: { min: 200, max: 20000, texto: 'Radio inicial de búsqueda (m)' },
  radius_step_m: { min: 100, max: 5000, texto: 'Cuánto crece el radio (m)' },
  radius_expand_every_s: { min: 5, max: 600, texto: 'Cada cuántos segundos crece (s)' },
  max_radius_m: { min: 500, max: 30000, texto: 'Radio máximo (m)' },
  offer_timeout_s: { min: 5, max: 120, texto: 'Tiempo para aceptar una oferta (s)' },
  batching_max_orders: { min: 1, max: 5, texto: 'Pedidos por viaje al agrupar' },
  batching_max_detour_m: { min: 0, max: 5000, texto: 'Desvío máximo al agrupar (m)' },
  rejection_penalty_score: { min: 0, max: 999, texto: 'Penalización por rechazo (puntos)' },
  rejection_cooldown_s: { min: 0, max: 86400, texto: 'Espera tras un rechazo (s)' },
};
/** Errores de cada campo numérico; `max_radius_m` no puede ser menor al inicial. Vacío = válido. */
export function validarDespacho(d: Record<string, string>): Record<string, string> {
  const e: Record<string, string> = {};
  for (const [k, l] of Object.entries(LIMITES_DESPACHO)) {
    const n = Number((d[k] ?? '').replace(',', '.'));
    if ((d[k] ?? '').trim() === '' || !Number.isFinite(n) || n < l.min || n > l.max) e[k] = `Entre ${l.min} y ${l.max}`;
  }
  if (!e.max_radius_m && !e.initial_radius_m && Number(d.max_radius_m) < Number(d.initial_radius_m)) e.max_radius_m = 'No puede ser menor al radio inicial';
  return e;
}

export interface EventoWebhook {
  id: string; direccion: 'inbound' | 'outbound'; proveedor: string; evento: string; endpoint: string | null; metodo: string | null; http: number | null;
  estado: 'received' | 'processed' | 'failed' | 'retrying' | 'dead'; intentos: number; error: string | null; firma_valida: boolean | null; pedido: string | null;
  payload: unknown; respuesta: unknown; creado: string;
}
export const ETIQUETA_WEBHOOK: Record<EventoWebhook['estado'], string> = { received: 'Recibido', processed: 'Procesado', failed: 'Falló', retrying: 'Reintentando', dead: 'Descartado' };

/** Integraciones que Tuki podría tener y por qué todavía no están. */
export const INTEGRACIONES: { id: string; nombre: string; detalle: string; falta: string }[] = [
  { id: 'mercadopago', nombre: 'Mercado Pago', detalle: 'Cobro con tarjeta y billetera.', falta: 'Credenciales de la cuenta y la pantalla de pago. Hoy todo se cobra en efectivo.' },
  { id: 'stripe', nombre: 'Stripe', detalle: 'Cobro con tarjeta.', falta: 'Credenciales y definir si se usa además de Mercado Pago.' },
  { id: 'pos', nombre: 'Sistemas de caja (POS)', detalle: 'Recibir pedidos en la caja del comercio.', falta: 'Acuerdo con cada sistema y su API.' },
  { id: 'weather', nombre: 'Clima', detalle: 'Activar el recargo por lluvia automáticamente.', falta: 'Elegir un proveedor y sus credenciales. Hoy el recargo se activa a mano.' },
];

export interface Zona { id: string; nombre: string; activa: boolean; recargo: number; barrios: string[]; pedidos: number }
export interface BarrioZona { nombre: string; zona: string | null; activo: boolean }
export interface ZonasObtenidas { zonas: Zona[]; barrios: BarrioZona[] }

/** Barrios que todavía no pertenecen a ninguna zona. */
export const barriosSinZona = (barrios: BarrioZona[]) => barrios.filter((b) => b.zona === null).map((b) => b.nombre);
/** Multiplicador total del envío: lluvia por zona, con tope de 5 como en el servidor. */
export const recargoTotal = (lluvia: number, zona: number) => Math.min(5, Math.round((lluvia || 1) * (zona || 1) * 100) / 100);
