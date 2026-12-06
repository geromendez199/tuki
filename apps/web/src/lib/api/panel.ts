// Capa de servicios del panel del local.
// Hoy opera sobre un almacén en memoria de la pestaña (datos de ejemplo, ficticios).
// Cada función marca con TODO la consulta real que la reemplaza.
// Solo se usa en el navegador: el panel se hidrata desde el cliente.
import type { Ajustes, EstadoTurno, FiltrosTurnos, NuevaTransaccion, NuevoTurno, Transaccion, Turno } from '@/types/panel';
import { ErrorPanel } from '@/types/panel';
import { simularLatencia } from './latencia';

type Almacen = { turnos: Turno[]; transacciones: Transaccion[]; ajustes: Ajustes; contador: number };

const almacen: Almacen = {
  turnos: [
    { id: 't1', cancha: 'Cancha 1', hora: '18:00', cliente: 'Lucía R.', estado: 'confirmado' },
    { id: 't2', cancha: 'Cancha 2', hora: '19:00', cliente: 'Martín G.', estado: 'pendiente' },
    { id: 't3', cancha: 'Cancha 1', hora: '19:00', cliente: 'Sofía P.', estado: 'confirmado' },
    { id: 't4', cancha: 'Cancha 1', hora: '20:00', cliente: 'Diego F.', estado: 'pendiente' },
    { id: 't5', cancha: 'Cancha 3', hora: '20:00', cliente: 'Valentina L.', estado: 'confirmado' },
    { id: 't6', cancha: 'Cancha 2', hora: '21:00', cliente: 'Tomás A.', estado: 'pendiente' },
    { id: 't7', cancha: 'Cancha 1', hora: '22:00', cliente: 'Julieta C.', estado: 'cancelado' },
    { id: 't8', cancha: 'Cancha 3', hora: '23:00', cliente: 'Nicolás B.', estado: 'pendiente' },
  ],
  transacciones: [
    { id: 'c1', hora: '17:55', cliente: 'Lucía R.', concepto: 'Pago total', medio: 'efectivo', montoCentavos: 1800000, turnoId: 't1' },
    { id: 'c2', hora: '18:20', cliente: 'Sofía P.', concepto: 'Seña', medio: 'transferencia', montoCentavos: 600000, turnoId: 't3' },
    { id: 'c3', hora: '18:40', cliente: 'Diego F.', concepto: 'Seña', medio: 'mercadopago', montoCentavos: 600000, turnoId: 't4' },
    { id: 'c4', hora: '19:05', cliente: 'Valentina L.', concepto: 'Pago total', medio: 'transferencia', montoCentavos: 2400000, turnoId: 't5' },
    { id: 'c5', hora: '19:30', cliente: 'Tomás A.', concepto: 'Seña', medio: 'efectivo', montoCentavos: 500000, turnoId: 't6' },
  ],
  ajustes: {
    nombreLocal: 'Complejo Ejemplo',
    reservaMismoDia: true,
    avisoConfirmacion: true,
    avisoWhatsapp: false,
  },
  contador: 100,
};

const copia = <T,>(v: T): T => structuredClone(v);
const nuevoId = (prefijo: string) => {
  almacen.contador += 1;
  return `${prefijo}${almacen.contador}`;
};
const horaActual = () => {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};
const hayConflicto = (cancha: string, hora: string, ignorarId?: string) =>
  almacen.turnos.some((t) => t.id !== ignorarId && t.cancha === cancha && t.hora === hora && t.estado !== 'cancelado');

// ---- Turnos ----

export async function listarTurnos(): Promise<Turno[]> {
  await simularLatencia();
  // TODO: Conectar con Supabase: select de bookings del local (RLS por local) ordenado por hora y cancha.
  return copia(almacen.turnos);
}

/** Filtra y busca turnos. Se llama en cada cambio de filtro, por eso también tiene latencia. */
export async function buscarTurnos(f: FiltrosTurnos): Promise<Turno[]> {
  await simularLatencia();
  // TODO: Conectar con Supabase: misma consulta con ilike sobre cliente/cancha y filtro de estado en la base.
  const q = f.texto.trim().toLowerCase();
  return copia(
    almacen.turnos
      .filter((t) => {
        if (f.estado === 'activos') return t.estado !== 'cancelado';
        if (f.estado === 'pendientes') return t.estado === 'pendiente';
        return true;
      })
      .filter((t) => !q || t.cliente.toLowerCase().includes(q) || t.cancha.toLowerCase().includes(q))
      .sort((a, b) => a.hora.localeCompare(b.hora) || a.cancha.localeCompare(b.cancha)),
  );
}

export async function guardarTurno(datos: NuevoTurno & { id?: string }): Promise<Turno> {
  await simularLatencia();
  if (datos.cliente.trim().length < 2) throw new ErrorPanel('Escribí el nombre de quien reserva.', 'validacion');
  if (hayConflicto(datos.cancha, datos.hora, datos.id)) {
    throw new ErrorPanel('Esa cancha ya tiene un turno a esa hora.', 'conflicto');
  }
  // TODO: Conectar con Supabase: RPC de staff que crea o edita el turno y valida el solapamiento en el servidor.
  const limpio = { cancha: datos.cancha, hora: datos.hora, cliente: datos.cliente.trim(), estado: datos.estado };
  if (datos.id) {
    const i = almacen.turnos.findIndex((t) => t.id === datos.id);
    if (i === -1) throw new ErrorPanel('Ese turno ya no existe.', 'no_encontrado');
    almacen.turnos[i] = { id: datos.id, ...limpio };
    return copia(almacen.turnos[i]!);
  }
  const nuevo: Turno = { id: nuevoId('t'), ...limpio };
  almacen.turnos.push(nuevo);
  return copia(nuevo);
}

export async function cambiarEstadoTurno(id: string, estado: EstadoTurno): Promise<Turno> {
  await simularLatencia();
  // TODO: Conectar con Supabase: RPC que cambia el estado y registra quién lo hizo (auditoría).
  const t = almacen.turnos.find((x) => x.id === id);
  if (!t) throw new ErrorPanel('Ese turno ya no existe.', 'no_encontrado');
  t.estado = estado;
  return copia(t);
}

// ---- Transacciones (cobros registrados a mano) ----

export async function listarTransacciones(): Promise<Transaccion[]> {
  await simularLatencia();
  // TODO: Conectar con Supabase: tabla de pagos del local (cuando exista) con monto en bigint.
  return copia(almacen.transacciones);
}

export async function registrarTransaccion(datos: NuevaTransaccion): Promise<Transaccion> {
  await simularLatencia();
  if (!Number.isInteger(datos.montoCentavos) || datos.montoCentavos <= 0) {
    throw new ErrorPanel('El monto tiene que ser mayor a cero.', 'validacion');
  }
  // TODO: Conectar con Supabase: RPC de caja que registra el cobro y lo vincula al turno en el servidor.
  const turno = datos.turnoId ? almacen.turnos.find((t) => t.id === datos.turnoId) : undefined;
  const nueva: Transaccion = {
    id: nuevoId('c'),
    hora: horaActual(),
    cliente: turno?.cliente ?? 'Sin turno asociado',
    concepto: datos.concepto,
    medio: datos.medio,
    montoCentavos: datos.montoCentavos,
    turnoId: turno?.id,
  };
  almacen.transacciones.unshift(nueva);
  return copia(nueva);
}

// ---- Ajustes ----

export async function obtenerAjustes(): Promise<Ajustes> {
  await simularLatencia();
  // TODO: Conectar con Supabase: lectura de la configuración del local.
  return copia(almacen.ajustes);
}

export async function guardarAjustes(p: Partial<Ajustes>): Promise<Ajustes> {
  await simularLatencia();
  if (p.nombreLocal !== undefined && p.nombreLocal.trim().length < 3) {
    throw new ErrorPanel('El nombre necesita al menos 3 letras.', 'validacion');
  }
  // TODO: Conectar con Supabase: RPC que actualiza la configuración del local (solo roles con permiso).
  almacen.ajustes = { ...almacen.ajustes, ...p, nombreLocal: (p.nombreLocal ?? almacen.ajustes.nombreLocal).trim() };
  return copia(almacen.ajustes);
}
