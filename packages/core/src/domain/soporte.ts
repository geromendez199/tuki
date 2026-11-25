// Soporte: tipos de la vista 360° de un reclamo y reglas puras (qué acciones corresponden, formato de tiempos).
import { tienePermiso, type PermisosAdmin } from './admin';

export type EstadoCasoAdmin = 'abierto' | 'en_atencion' | 'reposicion_prometida' | 'reintegro_solicitado' | 'resuelto';
export type Solicitud = 'reposicion' | 'reintegro';

export interface CasoLista { id: string; pedido: string; local: string; estado: EstadoCasoAdmin; solicitud: Solicitud; operador: string | null; creado: string; minutos: number; repetido: boolean }
export interface Caso360 {
  caso: { id: string; estado: EstadoCasoAdmin; solicitud: Solicitud; explicacion: string; operador: string | null; solucion: Solicitud | null; monto_centavos: number | null; aplicada: string | null; acreditada: string | null; devuelto_por: string | null; creado: string };
  items: { nombre: string; cantidad: number; subtotal_centavos: number }[];
  eventos: { en: string; autor: string; texto: string }[];
  pedido: { id: string; estado: string; entrega: 'envio' | 'retiro'; barrio: string; direccion: string | null; local: string; local_lat: number | null; local_lng: number | null; comida_centavos: number; envio_centavos: number; propina_centavos: number; total_centavos: number; pago_estado: string; creado: string; tomado: string | null };
  lineas: { nombre: string; cantidad: number; subtotal_centavos: number }[];
  tiempos: { estado: string; en: string }[];
  repartidor: { id: string; nombre: string; telefono: string; vehiculo: string } | null;
  ruta: { lat: number; lng: number; en: string }[];
  cliente: { pedidos: number; reclamos_30d: number; anonima: boolean; otros: { id: string; estado: EstadoCasoAdmin; pedido: string; creado: string }[] };
}

export const ETIQUETA_CASO_ADMIN: Record<EstadoCasoAdmin, string> = {
  abierto: 'Sin atender', en_atencion: 'En atención', reposicion_prometida: 'Reposición pendiente', reintegro_solicitado: 'Reintegro pendiente', resuelto: 'Resuelto',
};
export const ETIQUETA_SOLICITUD: Record<Solicitud, string> = { reposicion: 'Reposición', reintegro: 'Reintegro' };

export type AccionCaso = 'tomar' | 'aplicar' | 'confirmar' | 'reintegro';
/** Qué puede hacer la persona con un reclamo según su estado y sus permisos. El servidor vuelve a validar. */
export function accionesCaso(estado: EstadoCasoAdmin, p: PermisosAdmin | null | undefined): AccionCaso[] {
  const resolver = tienePermiso(p, 'support.resolve');
  const compensar = tienePermiso(p, 'support.compensate');
  switch (estado) {
    case 'abierto': return resolver ? ['tomar'] : [];
    case 'en_atencion': return resolver ? ['aplicar'] : [];
    case 'reposicion_prometida': return resolver ? ['confirmar'] : [];
    case 'reintegro_solicitado': return compensar ? ['reintegro'] : [];
    default: return [];
  }
}

/** 35 → "35 min"; 130 → "2 h 10 min"; 3000 → "2 d 2 h". */
export function duracionLegible(minutos: number): string {
  const m = Math.max(0, Math.round(minutos));
  if (m < 60) return `${m} min`;
  if (m < 1440) return m % 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${Math.floor(m / 60)} h`;
  const d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60);
  return h ? `${d} d ${h} h` : `${d} d`;
}
/** Minutos entre dos instantes ISO (puede ser fracción). */
export const minutosEntre = (a: string, b: string) => (new Date(b).getTime() - new Date(a).getTime()) / 60_000;
