// Finanzas: tipos de lo que devuelve el servidor y cálculos puros (períodos, importes, CSV de liquidaciones).
// Los importes del libro mayor vienen en pesos con dos decimales (NUMERIC(12,2)); los pedidos viejos están en centavos.
export interface ResumenFinanzas {
  desde: string; hasta: string;
  pedidos: number; cobrado: number; comida: number; envios: number; propinas: number; servicio: number; comision: number; descuentos_tuki: number;
  cancelados: number; sin_asiento: number; efectivo_en_repartidores: number;
  repartidores: { id: string; nombre: string; efectivo: number; tope: number; bloqueado: boolean }[];
  comercios: { id: string; nombre: string; saldo: number; pedidos: number }[];
  liquidaciones: Liquidacion[];
}
export type EstadoLiquidacion = 'pending' | 'processing' | 'paid' | 'failed';
export interface Liquidacion { id: string; desde: string; hasta: string; estado: EstadoLiquidacion; total: number; referencia: string | null; creada: string; comercios: number }
export interface LineaLiquidacion { id: string; nombre: string; pedidos: number; neto: number; razon_social: string | null; cuit: string | null; cbu: string | null; alias: string | null }
export interface AsientoMayor { id: number; asiento: string; pedido: string | null; tipo: string; parte: string; parte_id: string | null; nombre: string | null; monto: number; detalle: string | null; creado: string; lote: string | null }

export const ETIQUETA_ASIENTO: Record<string, string> = {
  customer_payment: 'Efectivo cobrado', food_subtotal: 'Comida', delivery_fee: 'Envío', tip: 'Propina', service_fee: 'Tarifa de servicio',
  discount_platform: 'Descuento de Tuki', discount_merchant: 'Descuento del comercio', platform_commission_debit: 'Comisión (comercio)',
  platform_commission_credit: 'Comisión (Tuki)', cash_deposit: 'Depósito de efectivo', adjustment: 'Ajuste manual', settlement_payout: 'Pago de liquidación',
  refund: 'Reembolso', chargeback: 'Contracargo', platform_delivery_margin: 'Margen de envío',
};
export const ETIQUETA_PARTE: Record<string, string> = { merchant: 'Comercio', rider: 'Repartidor', platform: 'Tuki', customer: 'Cliente' };

export type Rango = 'hoy' | '7d' | '30d';

/** Fecha (AAAA-MM-DD) en Argentina, que es la que usa el servidor para cortar los días. */
export function fechaAR(d: Date): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Argentina/Buenos_Aires', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
}
export function periodoDe(rango: Rango, ahora: Date = new Date()): { desde: string; hasta: string } {
  const dias = rango === 'hoy' ? 0 : rango === '7d' ? 6 : 29;
  return { desde: fechaAR(new Date(ahora.getTime() - dias * 86_400_000)), hasta: fechaAR(ahora) };
}
/** '2026-11-25' → '25/11'. */
export const fechaCorta = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
export const fechaValida = (t: string) => /^\d{4}-\d{2}-\d{2}$/.test(t) && !Number.isNaN(Date.parse(t));

/** "1.234,50" o "1234.5" → 1234.5. Devuelve null si no es un importe. */
export function parsearMonto(texto: string): number | null {
  const t = texto.trim().replace(/\s/g, '').replace('$', '');
  if (!t) return null;
  const normal = t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : t;
  if (!/^-?\d+(\.\d{1,2})?$/.test(normal)) return null;
  return Math.round(parseFloat(normal) * 100) / 100;
}

/** Pesos con decimales exactos, formato argentino. */
export function pesosAR(n: number): string {
  return new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', minimumFractionDigits: n % 1 === 0 ? 0 : 2, maximumFractionDigits: 2 }).format(n);
}

const celda = (v: string | number | null) => {
  const s = v === null || v === undefined ? '' : String(v);
  return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
/** CSV de un lote para planilla (Excel en español: separador ";" y coma decimal). */
export function csvLiquidacion(lineas: LineaLiquidacion[]): string {
  const cab = ['Comercio', 'Razón social', 'CUIT', 'CBU', 'Alias', 'Pedidos', 'Importe a transferir'];
  const filas = lineas.map((l) => [l.nombre, l.razon_social, l.cuit, l.cbu, l.alias, l.pedidos, l.neto.toFixed(2).replace('.', ',')]);
  return '﻿' + [cab, ...filas].map((f) => f.map(celda).join(';')).join('\r\n') + '\r\n';
}

export type EstadoKyb = 'pending_review' | 'approved' | 'rejected' | 'suspended';
export interface DatosFiscales {
  razon_social: string | null; cuit: string | null; comision: number | null; estado: EstadoKyb; creado: string | null; motivo: string | null;
  banco_cargado: boolean;
  /** Solo para quien puede editar datos bancarios; el resto ve únicamente `banco_cargado`. */
  banco: { titular: string; cbu: string | null; alias: string | null } | null;
}
export interface FilaKyb { id: string; nombre: string; razon_social: string; cuit: string; comision: number; estado: EstadoKyb; banco: boolean; motivo: string | null }
export interface ColaKyb { sin_datos: number; filas: FilaKyb[] }
export interface EstadoCobro { id: string; aprobado: boolean; estado: EstadoKyb | null; banco: boolean }

/** Por qué un comercio con saldo todavía no se puede liquidar; null si se puede. */
export function motivoNoLiquidable(c: EstadoCobro | undefined): string | null {
  if (!c || c.estado === null) return 'Sin datos fiscales';
  if (c.estado !== 'approved') return c.estado === 'suspended' ? 'Suspendido' : c.estado === 'rejected' ? 'Rechazado' : 'Verificación pendiente';
  return c.banco ? null : 'Sin CBU ni alias';
}

/** Acciones de verificación permitidas desde cada estado. `pideMotivo`: el servidor exige escribir el motivo. */
export const ACCIONES_KYB: Record<EstadoKyb, { a: EstadoKyb; texto: string; pideMotivo: boolean; permiso: string }[]> = {
  pending_review: [{ a: 'approved', texto: 'Aprobar', pideMotivo: false, permiso: 'merchants.approve' }, { a: 'rejected', texto: 'Rechazar', pideMotivo: true, permiso: 'merchants.approve' }],
  approved: [{ a: 'suspended', texto: 'Suspender', pideMotivo: true, permiso: 'merchants.suspend' }],
  suspended: [{ a: 'approved', texto: 'Reactivar', pideMotivo: false, permiso: 'merchants.suspend' }],
  rejected: [{ a: 'pending_review', texto: 'Volver a revisar', pideMotivo: false, permiso: 'merchants.approve' }],
};

/** Solo los dígitos de un CUIT escrito con o sin guiones. */
export const soloDigitos = (t: string) => t.replace(/\D/g, '');

/** CUIT/CUIL argentino: 11 dígitos con dígito verificador (módulo 11). Misma regla que valida el servidor. */
export function cuitValido(texto: string): boolean {
  const c = soloDigitos(texto);
  if (!/^\d{11}$/.test(c)) return false;
  const pesos = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2];
  const suma = pesos.reduce((a, p, i) => a + p * Number(c[i]), 0);
  let v = 11 - (suma % 11);
  if (v === 11) v = 0;
  if (v === 10) return false;
  return v === Number(c[10]);
}
/** '20416019615' → '20-41601961-5' (si no tiene 11 dígitos, lo devuelve como está). */
export function formatearCuit(texto: string): string {
  const c = soloDigitos(texto);
  return c.length === 11 ? `${c.slice(0, 2)}-${c.slice(2, 10)}-${c.slice(10)}` : texto;
}
export const ETIQUETA_KYB: Record<EstadoKyb, string> = { pending_review: 'Por revisar', approved: 'Aprobado', rejected: 'Rechazado', suspended: 'Suspendido' };

/** CBU: 22 dígitos con dos dígitos verificadores. Misma regla que valida el servidor. */
export function cbuValido(texto: string): boolean {
  const c = soloDigitos(texto);
  if (!/^\d{22}$/.test(c)) return false;
  const d = [...c].map(Number);
  const w1 = [7, 1, 3, 9, 7, 1, 3], w2 = [3, 9, 7, 1, 3, 9, 7, 1, 3, 9, 7, 1, 3];
  const v1 = (10 - (w1.reduce((a, p, i) => a + p * d[i], 0) % 10)) % 10;
  if (v1 !== d[7]) return false;
  return (10 - (w2.reduce((a, p, i) => a + p * d[8 + i], 0) % 10)) % 10 === d[21];
}
export const aliasValido = (t: string) => /^[A-Za-z0-9.-]{6,20}$/.test(t.trim());

export type TipoDocumento = 'constancia_inscripcion' | 'dni_titular' | 'habilitacion' | 'contrato' | 'otro';
export interface DocumentoComercio { id: string; tipo: TipoDocumento; nombre: string; path: string; mime: string | null; tamano: number | null; creado: string }
export const ETIQUETA_DOCUMENTO: Record<TipoDocumento, string> = { constancia_inscripcion: 'Constancia de inscripción', dni_titular: 'DNI del titular', habilitacion: 'Habilitación municipal', contrato: 'Contrato', otro: 'Otro' };
export const MIME_DOCUMENTOS = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];
export const MAX_BYTES_DOCUMENTO = 10 * 1024 * 1024;

/** Nombre de archivo seguro para Storage: sin acentos ni símbolos raros. */
export function nombreSeguro(nombre: string): string {
  const base = nombre.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9._-]+/g, '_').replace(/^_+|_+$/g, '');
  return (base || 'documento').slice(-80);
}
/** Mensaje de por qué no se puede subir el archivo, o null si está bien. */
export function errorDeArchivo(a: { type: string; size: number }): string | null {
  if (!MIME_DOCUMENTOS.includes(a.type)) return 'Solo se aceptan PDF o imágenes (JPG, PNG, WEBP).';
  if (a.size > MAX_BYTES_DOCUMENTO) return 'El archivo pesa más de 10 MB.';
  if (a.size === 0) return 'El archivo está vacío.';
  return null;
}
export const pesoLegible = (b: number | null) => (b === null ? '' : b < 1024 * 1024 ? `${Math.max(1, Math.round(b / 1024))} KB` : `${(b / 1024 / 1024).toFixed(1).replace('.', ',')} MB`);
