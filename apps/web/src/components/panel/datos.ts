// Etiquetas y estilos compartidos por las vistas del panel. Los tipos viven en src/types/panel.ts.
import type { EstadoTurno, MedioCobro, Turno } from '@/types/panel';

export const ETIQUETA_ESTADO: Record<EstadoTurno, string> = {
  reservando: 'Reservando',
  pendiente: 'Esperando seña',
  confirmado: 'Confirmado',
  completado: 'Completado',
  cancelado: 'Cancelado',
  ausente: 'No vino',
};

// El estado nunca se comunica solo con color: siempre va con su etiqueta.
export const ESTADO_CLASE: Record<EstadoTurno, string> = {
  reservando: 'bg-superficie-hundida text-texto-2',
  pendiente: 'bg-alerta-suave text-alerta',
  confirmado: 'bg-ok-suave text-ok',
  completado: 'bg-marca-suave text-marca',
  cancelado: 'bg-error-suave text-error',
  ausente: 'bg-error-suave text-error',
};

export const MEDIO_ETIQUETA: Record<MedioCobro, string> = {
  efectivo: 'Efectivo',
  transferencia: 'Transferencia',
  tarjeta: 'Tarjeta',
};

export const MEDIOS = Object.keys(MEDIO_ETIQUETA) as MedioCobro[];

/** Lo que se muestra cuando una seña no tiene medio de pago registrado: nunca se asume efectivo. */
export const SIN_DATO = 'Sin dato';
export const etiquetaMedio = (m: MedioCobro | null): string => (m ? MEDIO_ETIQUETA[m] : SIN_DATO);

/** Etiqueta de un casillero de la grilla: Pendiente, Señado, Pagado o Confirmado. Siempre con texto, nunca solo color. */
export function etiquetaCasillero(t: Turno): { texto: string; clase: string } {
  const saldo = t.totalCentavos - (t.senaCobrada ? t.senaCentavos : 0);
  if (t.estado === 'pendiente') return { texto: 'Pendiente', clase: 'bg-alerta-suave text-alerta' };
  if (t.estado === 'completado' || (t.estado === 'confirmado' && saldo <= 0)) return { texto: 'Pagado', clase: 'bg-ok-suave text-ok' };
  if (t.senaCobrada) return { texto: 'Señado', clase: 'bg-marca-suave text-marca' };
  return { texto: 'Confirmado', clase: 'bg-superficie-hundida text-texto' };
}

/** Turnos que ocupan la cancha: todo menos cancelados y ausentes. */
export const turnosActivos = (turnos: Turno[]) => turnos.filter((t) => t.estado !== 'cancelado' && t.estado !== 'ausente');

/** "Sábado 6 de diciembre" a partir de una fecha YYYY-MM-DD. */
export function fechaLarga(ymd: string): string {
  const [a, m, d] = ymd.split('-').map(Number);
  const texto = new Date(Date.UTC(a ?? 1970, (m ?? 1) - 1, d ?? 1)).toLocaleDateString('es-AR', {
    timeZone: 'UTC',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

export const CAMPO = 'min-h-12 w-full rounded-xl border border-control-borde bg-superficie px-3 text-base text-texto';
export const ETIQUETA = 'text-sm font-medium text-texto';
export const BOTON_PRIMARIO =
  'inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-marca px-6 text-base font-semibold text-sobre-marca transition-[transform,background-color] duration-300 hover:bg-marca/90 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60';
export const BOTON_SECUNDARIO =
  'inline-flex min-h-12 items-center justify-center rounded-full border border-control-borde px-6 text-base font-semibold text-texto transition-colors duration-300 hover:bg-marca-suave disabled:opacity-60';
export const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'] as const;

/** Minutos desde medianoche a "HH:MM". 1440 se muestra como 24:00. */
export const horaDeMinutos = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

export const METRICA = 'flex flex-col gap-2 rounded-2xl border border-linea bg-superficie p-5';
