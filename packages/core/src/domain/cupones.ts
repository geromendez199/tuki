// Mis cupones: textos y orden. Pura. El servidor decide qué cupones puede usar cada persona y valida de nuevo al aplicar.
export type TipoCupon = 'percent' | 'fixed' | 'free_delivery';
export interface CuponDisponible {
  codigo: string; nombre: string; tipo: TipoCupon; valor: number; minimo: number; solo_nuevos: boolean; hasta: string;
  dias: number[] | null; hora_desde: string | null; hora_hasta: string | null; personal: boolean; vale_ahora: boolean;
  comercios: { id: string; nombre: string }[];
}
export interface CuponUsado { codigo: string; nombre: string; descuento_centavos: number; pedido: string; fecha: string }
export interface MisCupones { activo: boolean; disponibles: CuponDisponible[]; usados: CuponUsado[] }

const DIAS = ['domingos', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábados'];

export function descuentoTexto(c: Pick<CuponDisponible, 'tipo' | 'valor'>): string {
  if (c.tipo === 'percent') return `${c.valor} % de descuento`;
  if (c.tipo === 'fixed') return `$${c.valor.toLocaleString('es-AR')} de descuento`;
  return 'Envío gratis';
}
/** Condiciones en frases cortas: compra mínima, días, horario, comercios y primer pedido. */
export function condicionesTexto(c: CuponDisponible): string[] {
  const out: string[] = [];
  if (c.minimo > 0) out.push(`Compra mínima de $${c.minimo.toLocaleString('es-AR')}`);
  if (c.solo_nuevos) out.push('Solo para tu primer pedido');
  if (c.dias && c.dias.length > 0 && c.dias.length < 7) out.push(`Vale ${[...c.dias].sort((a, b) => a - b).map((d) => DIAS[d]).join(', ')}`);
  if (c.hora_desde && c.hora_hasta) out.push(`De ${c.hora_desde} a ${c.hora_hasta} hs`);
  if (c.comercios.length > 0) out.push(`En ${c.comercios.map((x) => x.nombre).join(', ')}`);
  return out;
}
export function vigenciaTexto(hasta: string, ahora: Date = new Date()): string {
  const dias = Math.ceil((new Date(hasta).getTime() - ahora.getTime()) / 86_400_000);
  if (dias <= 0) return 'Vence hoy';
  if (dias === 1) return 'Vence mañana';
  return `Vence en ${dias} días`;
}
/** Cupones que se pueden aplicar ahora mismo en un local: vigentes hoy y, si tienen comercios, que incluyan ese. */
export function aplicablesEn(disponibles: CuponDisponible[], localId: string): CuponDisponible[] {
  return disponibles.filter((c) => c.vale_ahora && (c.comercios.length === 0 || c.comercios.some((x) => x.id === localId)));
}
