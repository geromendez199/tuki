// Finanzas del comercio: tipos de lo que devuelve el servidor, textos y CSV. Importes en centavos. Pura.
export type EstadoLiquidacion = 'pending' | 'processing' | 'paid' | 'failed';
export interface FinanzasComercio {
  estado_alta: 'pending_review' | 'approved' | 'rejected' | 'suspended' | 'sin_datos';
  comision_pct: number | null;
  cuenta_cargada: boolean;
  /** Positivo: Tuki te debe. Negativo: le debés a Tuki (por ejemplo, efectivo cobrado en retiros). */
  saldo_centavos: number;
  periodo: { pedidos: number; ventas_centavos: number; descuentos_centavos: number; comision_centavos: number; cobrado_en_local_centavos: number };
  pedidos: { pedido: string; fecha: string; venta_centavos: number; descuento_centavos: number; comision_centavos: number; cobrado_en_local_centavos: number; liquidado: boolean }[];
  liquidaciones: { id: string; desde: string; hasta: string; estado: EstadoLiquidacion; monto_centavos: number; referencia: string | null; pagada: string | null }[];
}

export const ETIQUETA_LIQUIDACION: Record<EstadoLiquidacion, string> = { pending: 'Pendiente de pago', processing: 'En proceso', paid: 'Pagada', failed: 'Falló, la revisamos' };
export const netoCentavos = (ventas: number, descuentos: number, comision: number) => ventas - descuentos - comision;

export function textoSaldo(centavos: number): { titulo: string; detalle: string } {
  if (centavos > 0) return { titulo: 'Tuki te debe', detalle: 'Se liquida a tu cuenta bancaria cuando Tuki arma una liquidación.' };
  if (centavos < 0) return { titulo: 'Le debés a Tuki', detalle: 'Es el efectivo que cobraste en retiros menos lo que te corresponde. Se compensa al liquidar.' };
  return { titulo: 'Estás al día', detalle: 'No hay saldo pendiente.' };
}

/** Por qué todavía no se puede cobrar; null si está todo listo. */
export function avisoCobro(f: Pick<FinanzasComercio, 'estado_alta' | 'cuenta_cargada'>): string | null {
  if (f.estado_alta === 'sin_datos') return 'Todavía no cargaste los datos fiscales del local. Sin eso no podemos liquidarte.';
  if (f.estado_alta === 'pending_review') return 'Estamos revisando los datos de tu local. Cuando se aprueben, empezamos a liquidarte.';
  if (f.estado_alta === 'rejected') return 'No pudimos aprobar los datos del local. Escribinos desde Ayuda para corregirlos.';
  if (f.estado_alta === 'suspended') return 'Tu local está suspendido. Escribinos desde Ayuda.';
  if (!f.cuenta_cargada) return 'Falta cargar la cuenta bancaria donde te depositamos. Pedísela a Atención de Tuki.';
  return null;
}

const celda = (v: string | number) => {
  const s = String(v);
  return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const pesos = (c: number) => (c / 100).toFixed(2).replace('.', ',');
/** CSV para planilla (Excel en español: separador ";" y coma decimal). */
export function csvPedidos(filas: FinanzasComercio['pedidos'], fechaCorta: (iso: string) => string): string {
  const cab = ['Pedido', 'Fecha', 'Ventas', 'Descuentos propios', 'Comisión Tuki', 'Neto', 'Cobrado en el local', 'Liquidado'];
  const cuerpo = filas.map((p) => [p.pedido, fechaCorta(p.fecha), pesos(p.venta_centavos), pesos(p.descuento_centavos), pesos(p.comision_centavos), pesos(netoCentavos(p.venta_centavos, p.descuento_centavos, p.comision_centavos)), pesos(p.cobrado_en_local_centavos), p.liquidado ? 'Sí' : 'No']);
  return '﻿' + [cab, ...cuerpo].map((f) => f.map(celda).join(';')).join('\r\n') + '\r\n';
}
