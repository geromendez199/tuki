// Constantes y formateadores del panel. Los tipos viven en src/types/panel.ts.
import type { ConceptoCobro, EstadoTurno, MedioCobro, Turno } from '@/types/panel';

export type { Ajustes, ConceptoCobro, EstadoTurno, MedioCobro, Transaccion, Turno } from '@/types/panel';

export const CANCHAS = ['Cancha 1', 'Cancha 2', 'Cancha 3'] as const;
export const DEPORTE_POR_CANCHA: Record<string, string> = {
  'Cancha 1': 'Fútbol 5',
  'Cancha 2': 'Pádel',
  'Cancha 3': 'Tenis',
};
export const HORAS = ['18:00', '19:00', '20:00', '21:00', '22:00', '23:00'] as const;

export const ETIQUETA_ESTADO: Record<EstadoTurno, string> = {
  pendiente: 'Pendiente',
  confirmado: 'Confirmado',
  cancelado: 'Cancelado',
};

export const MEDIO_ETIQUETA: Record<MedioCobro, string> = {
  efectivo: 'Efectivo',
  transferencia: 'Transferencia',
  mercadopago: 'Mercado Pago',
};

export const CONCEPTOS: ConceptoCobro[] = ['Seña', 'Pago total'];

export const turnosActivos = (turnos: Turno[]) => turnos.filter((t) => t.estado !== 'cancelado');

export const formatearPesos = (centavos: number) =>
  new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 }).format(centavos / 100);
