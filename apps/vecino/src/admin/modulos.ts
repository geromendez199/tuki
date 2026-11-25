// Catálogo de módulos del backoffice: una ruta por módulo, el permiso que lo habilita y su estado real.
// `listo: false` = la ruta existe pero el módulo todavía no está construido; la pantalla lo dice con honestidad.
import type { IconName } from '@tuki/core/src/ui/Icon';
import { tienePermiso, type PermisosAdmin } from '@tuki/core/src/domain/admin';

export type ModuloId =
  | 'resumen' | 'live-ops' | 'pedidos' | 'merchants' | 'altas' | 'riders' | 'finance' | 'marketing' | 'pricing'
  | 'support' | 'dispatch-config' | 'webhooks' | 'feature-flags' | 'settings';
export type ContadorId = 'pedidos' | 'support' | 'altas' | 'riders';

export interface Modulo {
  id: ModuloId;
  ruta: string;
  texto: string;
  icono: IconName;
  /** Permiso del servidor que habilita el módulo; null = todo el equipo. */
  permiso: string | null;
  listo: boolean;
  contador?: ContadorId;
  /** Solo si `listo` es false: qué va a resolver y qué falta. */
  pronto?: { resumen: string; incluye: string[]; bloqueo?: string };
}

export const GRUPOS: { titulo: string; modulos: Modulo[] }[] = [
  { titulo: 'Operación', modulos: [
    { id: 'resumen', ruta: '/admin', texto: 'Resumen', icono: 'inicio', permiso: null, listo: true },
    { id: 'live-ops', ruta: '/admin/live-ops', texto: 'Operación en vivo', icono: 'mapa', permiso: 'live.view', listo: false,
      pronto: {
        resumen: 'Mapa con pedidos, repartidores y comercios en tiempo real, y el panel de excepciones para intervenir.',
        incluye: ['Pedidos por estado y repartidores libres, ocupados o desconectados', 'Alertas: más de 5 min sin aceptar, más de 10 min sin repartidor, repartidor detenido más de 7 min', 'Reasignar repartidor, cancelar con motivo y responsable, reembolso total o parcial', 'Zonas: habilitar o deshabilitar barrios, recargo por demanda y radio máximo'],
        bloqueo: 'El mapa usa MapLibre con OpenStreetMap (sin costo). Falta construirlo y que los repartidores informen su ubicación.' } },
    { id: 'pedidos', ruta: '/admin/pedidos', texto: 'Pedidos', icono: 'cocina', permiso: 'live.view', listo: true, contador: 'pedidos' },
  ] },
  { titulo: 'Red', modulos: [
    { id: 'merchants', ruta: '/admin/merchants', texto: 'Comercios', icono: 'tienda', permiso: 'merchants.view', listo: true },
    { id: 'altas', ruta: '/admin/altas', texto: 'Altas de comercio', icono: 'nota', permiso: 'merchants.approve', listo: true, contador: 'altas' },
    { id: 'riders', ruta: '/admin/riders', texto: 'Repartidores', icono: 'reparto', permiso: 'riders.view', listo: true, contador: 'riders' },
  ] },
  { titulo: 'Dinero', modulos: [
    { id: 'finance', ruta: '/admin/finance', texto: 'Finanzas', icono: 'billetera', permiso: 'finance.view', listo: false,
      pronto: {
        resumen: 'Libro mayor de cada pedido, liquidaciones a comercios y repartidores, contracargos y ajustes manuales.',
        incluye: ['Desglose exacto: comida, envío, tarifa de servicio, propina, descuentos y quién los financia', 'Comisión de la plataforma y neto para comercio y repartidor', 'Lotes semanales o quincenales exportables a CSV, con estados pendiente, en proceso y pagado', 'Débitos y créditos manuales con motivo, siempre auditados'],
        bloqueo: 'Los pagos con Mercado Pago o Stripe necesitan credenciales. Hoy todo se cobra en efectivo.' } },
    { id: 'marketing', ruta: '/admin/marketing', texto: 'Marketing', icono: 'megafono', permiso: 'marketing.manage', listo: false,
      pronto: {
        resumen: 'Cupones y promociones con presupuesto máximo, y publicidad en el inicio.',
        incluye: ['Cupones de porcentaje, monto fijo o envío gratis', 'Segmentos: usuarios nuevos, compra mínima, comercios y horarios', 'Cofinanciación entre Tuki y el comercio, con apagado automático al llegar al tope', 'Banners del inicio y comercios destacados por zona'] } },
    { id: 'pricing', ruta: '/admin/pricing', texto: 'Tarifas y clima', icono: 'tarifa', permiso: 'pricing.manage', listo: false,
      pronto: {
        resumen: 'Tarifas de envío por tramo de distancia, tarifa de servicio y planes de suscripción.',
        incluye: ['Matriz de tarifas por kilómetro y por zona', 'Tarifa de servicio para el usuario', 'Planes Plus y One', 'Recargo automático por lluvia'],
        bloqueo: 'El recargo por lluvia necesita un proveedor de clima y sus credenciales; quedará apagado hasta tenerlas.' } },
  ] },
  { titulo: 'Atención', modulos: [
    { id: 'support', ruta: '/admin/support', texto: 'Reclamos', icono: 'soporte', permiso: 'support.view', listo: true, contador: 'support' },
  ] },
  { titulo: 'Plataforma', modulos: [
    { id: 'dispatch-config', ruta: '/admin/dispatch-config', texto: 'Motor de despacho', icono: 'controles', permiso: 'dispatch.manage', listo: false,
      pronto: {
        resumen: 'Parámetros de asignación de repartidores, editables sin publicar una versión nueva.',
        incluye: ['Radio inicial y expansión cada cierta cantidad de segundos', 'Agrupar varios pedidos por repartidor', 'Penalización por rechazos y tiempo de espera'] } },
    { id: 'webhooks', ruta: '/admin/webhooks', texto: 'Integraciones', icono: 'enlaces', permiso: 'webhooks.view', listo: false,
      pronto: {
        resumen: 'Registro de llamadas entrantes y salientes con pasarelas de pago y sistemas externos.',
        incluye: ['Estado HTTP, contenido JSON y firma', 'Reintento manual de lo que falló'],
        bloqueo: 'Se llena cuando haya integraciones reales. Hoy no hay ninguna conectada.' } },
    { id: 'feature-flags', ruta: '/admin/feature-flags', texto: 'Interruptores', icono: 'bandera', permiso: 'flags.manage', listo: false,
      pronto: {
        resumen: 'Interruptores para apagar funciones al instante, por zona o por comercio.',
        incluye: ['Medios de pago, cupones, modo lluvia y envío a domicilio', 'Cambios en vivo, sin publicar una versión nueva'] } },
  ] },
  { titulo: 'Sistema', modulos: [
    { id: 'settings', ruta: '/admin/settings', texto: 'Auditoría', icono: 'llave', permiso: 'settings.audit.view', listo: true },
  ] },
];

export const MODULOS: Modulo[] = GRUPOS.flatMap((g) => g.modulos);

/** Módulos que la persona puede ver, agrupados; los grupos vacíos se omiten. */
export function gruposVisibles(p: PermisosAdmin | null | undefined) {
  return GRUPOS.map((g) => ({ titulo: g.titulo, modulos: g.modulos.filter((m) => tienePermiso(p, m.permiso)) })).filter((g) => g.modulos.length > 0);
}

export function moduloDe(pathname: string): Modulo | undefined {
  const limpio = pathname.replace(/\/+$/, '') || '/';
  return MODULOS.find((m) => m.ruta === limpio);
}
