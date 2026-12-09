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

export type Cancha = {
  readonly id: string;
  nombre: string;
  /** Duraciones que se venden en la cancha (una o dos). Permite elegir 60 o 90 al cargar un turno. */
  duraciones: number[];
};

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
  /** Turno fijo al que pertenece este turno (abono semanal), o null si es un turno suelto. */
  recurringId: string | null;
  /** Notas internas del local para este turno. */
  notas: string | null;
};

export type NuevoTurno = {
  canchaId: string;
  iniciaEn: string;
  cliente: string;
  telefono: string;
  /** Si es true y el local pide seña, el turno se confirma sin esperar el cobro. */
  confirmar: boolean;
  /** Duración elegida (60 o 90 en canchas con dos turnos). Sin valor: la duración base de la cancha. */
  duracionMinutos?: number;
};

/** Miembro del equipo del local: sólo la persona titular puede ver y cambiar esta lista. */
export type MiembroEquipo = {
  readonly userId: string;
  rol: 'owner' | 'staff';
  nombre: string;
  apellido: string;
  dni: string;
  creadoEn: string;
};

/** Turno fijo semanal (abono). `diaSemana` sigue la base: 0 = domingo ... 6 = sábado. */
export type TurnoFijo = {
  readonly id: string;
  canchaId: string;
  cancha: string;
  diaSemana: number;
  inicioMin: number;
  finMin: number;
  cliente: string;
  telefono: string;
  fechaInicio: string;
  fechaFin: string | null;
  estado: 'activa' | 'pausada';
  notas: string | null;
  /** Ocurrencias futuras todavía reservadas. Cero si está pausado o vencido. */
  semanasRestantes: number;
  /** Fecha YYYY-MM-DD en la zona del local de la última ocurrencia futura, o null. */
  ultimoTurno: string | null;
};

export type HorarioLibre = { iniciaEn: string; hora: string; precioCentavos: number; disponible: boolean };

export type MedioCobro = 'efectivo' | 'transferencia' | 'tarjeta';
export type TipoMovimiento = 'cobro_saldo' | 'venta_extra' | 'sena';

export type Movimiento = {
  readonly id: string;
  hora: string;
  tipo: TipoMovimiento;
  concepto: string;
  cliente: string | null;
  /** Medio con que se cobró. Nulo cuando la seña se registró sin medio: la pantalla lo muestra como "Sin dato". */
  medio: MedioCobro | null;
  montoCentavos: number;
  turnoId: string | null;
  /** Seña de un turno que después se canceló: sigue contando en la caja. */
  turnoCancelado: boolean;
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

// ---- Edición de la ficha del local (datos, fotos, logo y canchas) ----

export type FichaEditable = {
  readonly id: string;
  nombre: string;
  direccion: string;
  barrio: string;
  referencia: string;
  whatsapp: string;
  pausadoWhatsapp: boolean;
  latitud: string;
  longitud: string;
  descripcion: string;
  servicios: Record<string, boolean>;
  logoEstado: string;
  tieneLogo: boolean;
};

export type FotoLocal = { readonly id: string; orden: number; estado: string };

export type CanchaEditable = {
  readonly id: string;
  nombre: string;
  categoriaId: string;
  precioCentavos: number;
  duracionMinutos: number;
  /** Duraciones que se venden (una o dos, de la base en adelante). Siempre incluye duracionMinutos. */
  duracionesPermitidas: number[];
  techada: boolean;
  superficie: string;
  activo: boolean;
};

export type CategoriaOpcion = { readonly id: string; nombre: string };

// ---- Horarios y publicación ----

/** Un tramo de apertura: día 0 (domingo) a 6 (sábado), minutos desde medianoche en la zona del local. */
export type TramoHorario = { diaSemana: number; abreMin: number; cierraMin: number };

/** Estado del local en la base. Pendiente = oculto; activo = publicado. Suspendido y archivado los administra Tuki. */
export type EstadoLocal = 'pendiente' | 'activo' | 'suspendido' | 'archivado';

/** Regla de precio por franja: sobreescribe el precio base de una cancha o de todo el local. */
export type Tarifa = {
  readonly id: string;
  /** null = aplica a todas las canchas del local. */
  canchaId: string | null;
  cancha: string;
  etiqueta: string;
  /** 0 = domingo ... 6 = sábado. null = todos los días. */
  dias: number[] | null;
  /** Minutos desde medianoche en la zona del local. */
  desdeMin: number;
  hastaMin: number;
  precioCentavos: number;
  /** Si dos reglas coinciden, gana la de mayor prioridad. */
  prioridad: number;
  vigenteDesde: string | null;
  vigenteHasta: string | null;
  activa: boolean;
};

export type NuevaTarifa = Omit<Tarifa, 'cancha' | 'id'> & { id: string | null };

export type ProveedorCobro = 'transferencia' | 'efectivo';
export type CuentaCobro = { proveedor: ProveedorCobro | null; referencia: string };


/** Bloqueo de cancha o de todo el local (lluvia, mantenimiento, torneo). No cancela reservas. */
export type Bloqueo = {
  readonly id: string;
  /** null = todo el local. */
  canchaId: string | null;
  cancha: string;
  motivo: string;
  detalle: string;
  iniciaEn: string; // instante ISO
  terminaEn: string;
  hora: string;
  horaFin: string;
};

/** Extra del catálogo del local (alquiler de paletas, pelotas, bebidas). Solo se ven los activos. */
export type Extra = {
  readonly id: string;
  nombre: string;
  precioCentavos: number;
  activo: boolean;
};

/** Extra cargado en un turno. El precio y el nombre se congelan al agregarlo. */
export type ExtraDeTurno = {
  readonly id: string;
  nombre: string;
  precioCentavos: number;
  cantidad: number;
};
