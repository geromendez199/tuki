// Portal de Comercio: cifras, rangos de fechas y comparaciones. Pura, sin red. Los números salen del servidor.
import { OFFSET_RAFAELA_MIN } from './clock';

export interface MetricasLocal {
  pedidos: number;
  ventas_centavos: number;
  ticket_centavos: number;
  cancelados: number;
  envios: number;
  retiros: number;
  demora_media_min: number | null;
}
export interface AlertasLocal { cancelados_hoy: number; activos: number; sin_aceptar: number; con_demora: number; reclamos_abiertos: number }
export interface ResumenComercio {
  hoy: MetricasLocal; ayer: MetricasLocal; siete: MetricasLocal; treinta: MetricasLocal;
  por_hora_hoy: number[]; alertas: AlertasLocal;
}
export type Problema = 'cancelado' | 'demora' | 'reclamo';
export type GrupoPedidosLocal = 'todos' | 'activos' | 'entregados' | 'cancelados';
export interface FilaPedidoLocal {
  id: string; estado: string; entrega: 'envio' | 'retiro'; creado_en: string; comida_centavos: number; total_centavos: number; problemas: Problema[];
}
export interface PaginaPedidosLocal { total: number; filas: FilaPedidoLocal[] }
export interface ReporteComercio {
  dias: number; actual: MetricasLocal; anterior: MetricasLocal; anterior_desde: string; anterior_hasta: string;
  serie: { dia: string; pedidos: number; ventas_centavos: number }[];
}

export const ETIQUETA_PROBLEMA: Record<Problema, string> = { cancelado: 'Cancelado', demora: 'Con demora', reclamo: 'Con reclamo' };
export const GRUPOS_PEDIDOS: { valor: GrupoPedidosLocal; texto: string }[] = [
  { valor: 'todos', texto: 'Todos' }, { valor: 'activos', texto: 'En curso' }, { valor: 'entregados', texto: 'Cerrados' }, { valor: 'cancelados', texto: 'Cancelados' },
];

export type PresetRango = 'hoy' | '7' | '30' | '90';
export const PRESETS_RANGO: { valor: PresetRango; texto: string }[] = [
  { valor: 'hoy', texto: 'Hoy' }, { valor: '7', texto: '7 días' }, { valor: '30', texto: '30 días' }, { valor: '90', texto: '90 días' },
];

/** Fecha de hoy en Rafaela como AAAA-MM-DD. */
export function hoyRafaela(ahora: Date = new Date()): string {
  return new Date(ahora.getTime() + OFFSET_RAFAELA_MIN * 60_000).toISOString().slice(0, 10);
}
export function sumarDias(iso: string, dias: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}
/** Rango [desde, hasta] que termina hoy. "7" son los últimos 7 días incluido hoy. */
export function rangoPreset(p: PresetRango, ahora: Date = new Date()): { desde: string; hasta: string } {
  const hasta = hoyRafaela(ahora);
  const n = p === 'hoy' ? 1 : Number(p);
  return { desde: sumarDias(hasta, -(n - 1)), hasta };
}
/** "18/11" a partir de AAAA-MM-DD. */
export function diaCorto(iso: string): string {
  return `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
}
export function textoRango(desde: string, hasta: string): string {
  return desde === hasta ? diaCorto(desde) : `${diaCorto(desde)} al ${diaCorto(hasta)}`;
}

export interface Variacion { sentido: 'sube' | 'baja' | 'igual' | 'sin_base'; pct: number | null; texto: string }
/** Comparación con el período anterior. Sin base (anterior en cero) no se inventa un porcentaje. */
export function variacion(actual: number, anterior: number, contra = 'antes'): Variacion {
  if (anterior === 0) return actual === 0 ? { sentido: 'igual', pct: 0, texto: `Igual que ${contra}` } : { sentido: 'sin_base', pct: null, texto: 'Sin base para comparar' };
  const pct = Math.round(((actual - anterior) / anterior) * 100);
  if (pct === 0) return { sentido: 'igual', pct: 0, texto: `Igual que ${contra}` };
  return { sentido: pct > 0 ? 'sube' : 'baja', pct, texto: `${pct > 0 ? '+' : '−'}${Math.abs(pct).toLocaleString('es-AR')} % vs. ${contra}` };
}

/** Frase de las alertas en vivo; null si no hay nada que atender. */
export function frasesAlertas(a: AlertasLocal): { texto: string; tono: 'alerta' | 'error' }[] {
  const out: { texto: string; tono: 'alerta' | 'error' }[] = [];
  if (a.sin_aceptar > 0) out.push({ texto: `${a.sin_aceptar} ${a.sin_aceptar === 1 ? 'pedido espera' : 'pedidos esperan'} que lo aceptes hace más de 5 minutos`, tono: 'error' });
  if (a.con_demora > 0) out.push({ texto: `${a.con_demora} ${a.con_demora === 1 ? 'pedido va' : 'pedidos van'} más lento que la demora prometida`, tono: 'alerta' });
  if (a.reclamos_abiertos > 0) out.push({ texto: `${a.reclamos_abiertos} ${a.reclamos_abiertos === 1 ? 'reclamo abierto' : 'reclamos abiertos'}`, tono: 'alerta' });
  return out;
}

export const textoDemora = (min: number | null) => (min === null ? 'Sin datos' : `${min} min`);

/** Importe redondeado a pesos enteros (centavos → centavos múltiplo de 100), para cifras de resumen. */
export const aPesosEnteros = (centavos: number) => Math.round(centavos / 100) * 100;
