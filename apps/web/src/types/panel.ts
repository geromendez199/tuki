// Tipos del panel del local. Son el contrato entre la UI y la capa de servicios (src/lib/api/panel.ts),
// que los arma a partir de las tablas y RPC reales (packages/core/src/backend/database.types.ts).
import type { Moneda } from '@/lib/ciudad';

/** Estados de una reserva en la base, sin el hold de 7 minutos que el panel no muestra. */
export type EstadoTurno = 'reservando' | 'pendiente' | 'confirmado' | 'completado' | 'cancelado' | 'ausente';

export type Local = {
  readonly id: string;
  nombre: string;
  /** Rol de la persona en el local: titular, encargado, etc. "plataforma" si entra como administración. */
  rol: string;
};

export type Cancha = { readonly id: string; nombre: string };

export type FichaLocal = {
  readonly id: string;
  nombre: string;
  zonaHoraria: string;
  moneda: Moneda;
  senaPorcentaje: number;
  cancelacionHoras: number;
  canchas: Cancha[];
};

export type Turno = {
  readonly id: string;
  codigo: string;
  canchaId: string;
  cancha: string;
  iniciaEn: string; // instante ISO
  terminaEn: string;
  hora: string; // HH:MM en la zona horaria del local
  cliente: string;
  telefono: string | null;
  estado: EstadoTurno;
  totalCentavos: number; // dinero siempre en centavos (bigint en la base)
  senaCentavos: number;
  senaCobrada: boolean;
};

export type NuevoTurno = {
  canchaId: string;
  iniciaEn: string;
  cliente: string;
  telefono: string;
  /** Si es true y el local pide seña, el turno se confirma sin esperar el cobro. */
  confirmar: boolean;
};

export type HorarioLibre = { iniciaEn: string; hora: string; precioCentavos: number; disponible: boolean };

export type MedioCobro = 'efectivo' | 'transferencia' | 'mercado_pago' | 'tarjeta';
export type TipoMovimiento = 'cobro_saldo' | 'venta_extra';

export type Movimiento = {
  readonly id: string;
  hora: string;
  tipo: TipoMovimiento;
  concepto: string;
  cliente: string | null;
  medio: MedioCobro;
  montoCentavos: number;
  turnoId: string | null;
};

export type NuevoMovimiento = {
  tipo: TipoMovimiento;
  concepto: string;
  medio: MedioCobro;
  montoCentavos: number;
  turnoId?: string;
};

export type FiltroEstado = 'todos' | 'activos' | 'pendientes';

export type CodigoErrorPanel = 'red' | 'sesion' | 'permiso' | 'validacion' | 'conflicto' | 'no_encontrado' | 'servidor';

/** Error de dominio que la UI puede mostrar tal cual. */
export class ErrorPanel extends Error {
  constructor(
    message: string,
    readonly codigo: CodigoErrorPanel,
  ) {
    super(message);
    this.name = 'ErrorPanel';
  }
}
