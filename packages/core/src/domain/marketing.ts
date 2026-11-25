// Marketing: tipos de las promociones y reglas puras para el formulario. El servidor valida todo otra vez.
import { fechaValida, pesosAR } from './finanzas';

export type TipoPromo = 'percent' | 'fixed' | 'free_delivery';
export type EstadoPromo = 'draft' | 'active' | 'paused' | 'exhausted' | 'expired';

export interface Promo {
  id: string; codigo: string; nombre: string; tipo: TipoPromo; valor: number; minimo: number; solo_nuevos: boolean; limite_usuario: number;
  desde: string; hasta: string; parte_tuki: number; tope: number; gastado: number; estado: EstadoPromo; vigente: boolean; usos: number;
  comercios: { id: string; nombre: string }[];
}
export interface DatosPromo {
  codigo: string; nombre: string; tipo: TipoPromo; valor: string; minimo: string; solo_nuevos: boolean; limite_usuario: string;
  desde: string; hasta: string; parte_tuki: string; tope: string; comercios: string[];
}

export const ETIQUETA_TIPO: Record<TipoPromo, string> = { percent: 'Porcentaje', fixed: 'Monto fijo', free_delivery: 'Envío gratis' };

/** "20 % de descuento", "$500 de descuento", "Envío gratis". */
export function describirPromo(p: Pick<Promo, 'tipo' | 'valor'>): string {
  return p.tipo === 'percent' ? `${p.valor} % de descuento` : p.tipo === 'fixed' ? `${pesosAR(p.valor)} de descuento` : 'Envío gratis';
}

/** Estado que se le muestra a la persona, mezclando el guardado con las fechas. */
export function estadoVisible(p: Pick<Promo, 'estado' | 'desde' | 'hasta' | 'vigente'>, ahora: Date = new Date()): string {
  if (p.estado === 'draft') return 'Borrador';
  if (p.estado === 'paused') return 'Pausada';
  if (p.estado === 'exhausted') return 'Presupuesto agotado';
  if (new Date(p.hasta).getTime() < ahora.getTime()) return 'Vencida';
  if (new Date(p.desde).getTime() > ahora.getTime()) return 'Programada';
  return p.vigente ? 'Vigente' : 'Inactiva';
}

const num = (t: string) => { const n = Number(t.replace(',', '.')); return t.trim() !== '' && Number.isFinite(n) ? n : null; };

/** Errores de cada campo (vacío = todo bien). Mismas reglas que `ops_promo_guardar`. */
export function validarPromo(d: DatosPromo): Partial<Record<keyof DatosPromo, string>> {
  const e: Partial<Record<keyof DatosPromo, string>> = {};
  if (d.nombre.trim().length < 3 || d.nombre.trim().length > 80) e.nombre = 'Entre 3 y 80 caracteres';
  if (!/^[A-Z0-9_-]{3,24}$/.test(d.codigo.trim().toUpperCase())) e.codigo = '3 a 24 letras, números, guion o guion bajo';
  const v = num(d.valor);
  if (d.tipo === 'percent' && (v === null || v <= 0 || v > 100)) e.valor = 'Un porcentaje entre 1 y 100';
  if (d.tipo === 'fixed' && (v === null || v <= 0)) e.valor = 'Un monto mayor a cero';
  const m = num(d.minimo || '0');
  if (m === null || m < 0) e.minimo = 'Cero o más';
  const l = num(d.limite_usuario);
  if (l === null || l < 1 || !Number.isInteger(l)) e.limite_usuario = 'Un número entero, 1 o más';
  const t = num(d.parte_tuki);
  if (t === null || t < 0 || t > 100) e.parte_tuki = 'Entre 0 y 100';
  const tope = num(d.tope);
  if (tope === null || tope <= 0) e.tope = 'Un monto mayor a cero';
  if (!fechaValida(d.desde)) e.desde = 'AAAA-MM-DD';
  if (!fechaValida(d.hasta)) e.hasta = 'AAAA-MM-DD';
  if (!e.desde && !e.hasta && d.hasta < d.desde) e.hasta = 'No puede ser anterior al inicio';
  return e;
}

/** Cuánto paga el comercio de cada descuento: lo que no paga Tuki. */
export const parteComercio = (parteTuki: number) => Math.round((100 - parteTuki) * 100) / 100;

/** Cuánto del presupuesto se usó, de 0 a 1. */
export const usoPresupuesto = (p: Pick<Promo, 'gastado' | 'tope'>) => (p.tope > 0 ? Math.min(1, p.gastado / p.tope) : 0);

/** Descuento de una línea para el resumen del pedido (ya viene calculado por el servidor). */
export const totalConDescuento = (total: number, descuento: number) => Math.max(0, total - descuento);
