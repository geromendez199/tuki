// Tipos del panel del local. Son el contrato entre la UI y la capa de servicios.
// Cuando haya base, estos tipos se generan o se validan contra packages/core/src/backend/database.types.ts.

export type EstadoTurno = 'pendiente' | 'confirmado' | 'cancelado';

export type Turno = {
  readonly id: string;
  cancha: string;
  hora: string; // HH:MM, en la zona horaria de la ciudad del local
  cliente: string;
  estado: EstadoTurno;
};

export type NuevoTurno = Omit<Turno, 'id'>;

export type MedioCobro = 'efectivo' | 'transferencia' | 'mercadopago';
export type ConceptoCobro = 'Seña' | 'Pago total';

export type Transaccion = {
  readonly id: string;
  hora: string;
  cliente: string;
  concepto: ConceptoCobro;
  medio: MedioCobro;
  montoCentavos: number; // dinero siempre en centavos (bigint en la base)
  turnoId?: string;
};

export type NuevaTransaccion = Omit<Transaccion, 'id' | 'hora' | 'cliente'> & { turnoId?: string };

export type Ajustes = {
  nombreLocal: string;
  reservaMismoDia: boolean;
  avisoConfirmacion: boolean;
  avisoWhatsapp: boolean;
};

export type FiltroEstado = 'todos' | 'activos' | 'pendientes';

export type FiltrosTurnos = {
  texto: string;
  estado: FiltroEstado;
};

/** Error de dominio que la UI puede mostrar tal cual. */
export class ErrorPanel extends Error {
  constructor(
    message: string,
    readonly codigo: 'red' | 'validacion' | 'conflicto' | 'no_encontrado',
  ) {
    super(message);
    this.name = 'ErrorPanel';
  }
}
