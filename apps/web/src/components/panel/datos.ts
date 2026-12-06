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
