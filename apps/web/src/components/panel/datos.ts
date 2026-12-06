// Datos de EJEMPLO del panel. Son ficticios y se muestran rotulados como tales.
// No están conectados a la base: los cambios viven en la sesión de la pestaña.

export type EstadoTurno = 'pendiente' | 'confirmado' | 'cancelado';

export type Turno = {
  id: string;
  cancha: string;
  hora: string; // HH:MM
  cliente: string;
  estado: EstadoTurno;
};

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

export const TURNOS_EJEMPLO: Turno[] = [
  { id: 't1', cancha: 'Cancha 1', hora: '18:00', cliente: 'Lucía R.', estado: 'confirmado' },
  { id: 't2', cancha: 'Cancha 2', hora: '19:00', cliente: 'Martín G.', estado: 'pendiente' },
  { id: 't3', cancha: 'Cancha 1', hora: '19:00', cliente: 'Sofía P.', estado: 'confirmado' },
  { id: 't4', cancha: 'Cancha 1', hora: '20:00', cliente: 'Diego F.', estado: 'pendiente' },
  { id: 't5', cancha: 'Cancha 3', hora: '20:00', cliente: 'Valentina L.', estado: 'confirmado' },
  { id: 't6', cancha: 'Cancha 2', hora: '21:00', cliente: 'Tomás A.', estado: 'pendiente' },
  { id: 't7', cancha: 'Cancha 1', hora: '22:00', cliente: 'Julieta C.', estado: 'cancelado' },
  { id: 't8', cancha: 'Cancha 3', hora: '23:00', cliente: 'Nicolás B.', estado: 'pendiente' },
];

export type Ajustes = {
  nombreLocal: string;
  reservaMismoDia: boolean;
  avisoConfirmacion: boolean;
  avisoWhatsapp: boolean;
};

export const AJUSTES_EJEMPLO: Ajustes = {
  nombreLocal: 'Complejo Ejemplo',
  reservaMismoDia: true,
  avisoConfirmacion: true,
  avisoWhatsapp: false,
};

export const turnosActivos = (turnos: Turno[]) => turnos.filter((t) => t.estado !== 'cancelado');

// Transacciones: cobros que registra el local a mano. No hay cobro en línea todavía.
export type MedioCobro = 'efectivo' | 'transferencia' | 'mercadopago';
export type ConceptoCobro = 'Seña' | 'Pago total';

export type Transaccion = {
  id: string;
  hora: string; // HH:MM
  cliente: string;
  concepto: ConceptoCobro;
  medio: MedioCobro;
  montoCentavos: number;
  turnoId?: string;
};

export const MEDIO_ETIQUETA: Record<MedioCobro, string> = {
  efectivo: 'Efectivo',
  transferencia: 'Transferencia',
  mercadopago: 'Mercado Pago',
};

export const TRANSACCIONES_EJEMPLO: Transaccion[] = [
  { id: 'c1', hora: '17:55', cliente: 'Lucía R.', concepto: 'Pago total', medio: 'efectivo', montoCentavos: 1800000, turnoId: 't1' },
  { id: 'c2', hora: '18:20', cliente: 'Sofía P.', concepto: 'Seña', medio: 'transferencia', montoCentavos: 600000, turnoId: 't3' },
  { id: 'c3', hora: '18:40', cliente: 'Diego F.', concepto: 'Seña', medio: 'mercadopago', montoCentavos: 600000, turnoId: 't4' },
  { id: 'c4', hora: '19:05', cliente: 'Valentina L.', concepto: 'Pago total', medio: 'transferencia', montoCentavos: 2400000, turnoId: 't5' },
  { id: 'c5', hora: '19:30', cliente: 'Tomás A.', concepto: 'Seña', medio: 'efectivo', montoCentavos: 500000, turnoId: 't6' },
];

export const formatearPesos = (centavos: number) =>
  new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 }).format(centavos / 100);
