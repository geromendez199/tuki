// Capa de servicios del panel del local: ver ./base.ts para el contrato general (RLS, RPC security definer, solo navegador).
import { supabase } from '@tuki/core/src/backend/cliente';
import { horaLocal } from '@/lib/publico';
import { FichaLocal, MedioCobro, Movimiento, NuevoMovimiento, NuevaTarifa, ProveedorCobro, CuentaCobro, Tarifa, TipoMovimiento, Extra, ExtraDeTurno, ErrorPanel } from '@/types/panel';
import { aErrorPanel, limitesDelDia } from './base';

// ---- Caja ----

export type FilaMovimiento = {
  id: string;
  tipo: string;
  concepto: string;
  monto_centavos: number;
  metodo_pago: string | null;
  creado_en: string;
  booking_id: string | null;
  bookings?: { contacto_nombre: string | null } | null;
  contacto_nombre?: string | null;
  turno_cancelado?: boolean;
};

export function aMovimiento(f: FilaMovimiento, zona: string, cliente?: string | null): Movimiento {
  return {
    id: f.id,
    hora: horaLocal(new Date(f.creado_en), zona),
    tipo: f.tipo as TipoMovimiento,
    concepto: f.concepto,
    cliente: f.contacto_nombre?.trim() || f.bookings?.contacto_nombre?.trim() || cliente || null,
    medio: (f.metodo_pago as MedioCobro | null) ?? null,
    montoCentavos: Number(f.monto_centavos),
    turnoId: f.booking_id,
    turnoCancelado: f.turno_cancelado === true,
  };
}

/**
 * Movimientos de caja de un día, del más nuevo al más viejo. La función del servidor une los cobros
 * registrados con las señas cobradas a mano en ese día (también las de turnos cancelados, marcadas).
 */
export async function listarMovimientos(ficha: FichaLocal, fecha: string): Promise<Movimiento[]> {
  const { desde, hasta } = limitesDelDia(fecha, ficha.zonaHoraria);
  const { data, error } = await supabase.rpc('caja_movimientos', { p_venue_id: ficha.id, p_desde: desde, p_hasta: hasta });
  if (error) throw aErrorPanel(error);
  return ((data ?? []) as unknown as FilaMovimiento[]).map((f) => aMovimiento(f, ficha.zonaHoraria));
}

/** Registra un cobro de saldo (validado contra el saldo del turno) o una venta sin turno. */
export async function registrarMovimiento(ficha: FichaLocal, datos: NuevoMovimiento, cliente?: string | null): Promise<Movimiento> {
  if (!Number.isInteger(datos.montoCentavos) || datos.montoCentavos <= 0) {
    throw new ErrorPanel('El monto tiene que ser mayor a cero.', 'validacion');
  }
  if (datos.tipo === 'cobro_saldo' && !datos.turnoId) throw new ErrorPanel('Elegí el turno que se está cobrando.', 'validacion');
  if (!datos.concepto.trim()) throw new ErrorPanel('Escribí el concepto.', 'validacion');
  const { data, error } = await supabase.rpc('registrar_movimiento_caja', {
    p_venue_id: ficha.id,
    p_tipo: datos.tipo,
    p_monto_centavos: datos.montoCentavos,
    p_metodo: datos.medio,
    p_concepto: datos.concepto.trim(),
    p_booking_id: datos.turnoId,
  });
  if (error) throw aErrorPanel(error);
  return aMovimiento(data as unknown as FilaMovimiento, ficha.zonaHoraria, cliente);
}


// ---- Tarifas por franja y cobros del local ----

/** Las RPC declaran algunos parámetros opcionales como obligatorios; en SQL aceptan null. */
export const sinValor = <T,>(v: T | null): T => v as T;

export const COLUMNAS_TARIFA =
  'id, resource_id, etiqueta, dias_semana, desde_min, hasta_min, precio_centavos, prioridad, vigente_desde, vigente_hasta, activa, resources(nombre)';

export type FilaTarifa = {
  id: string;
  resource_id: string | null;
  etiqueta: string;
  dias_semana: number[] | null;
  desde_min: number;
  hasta_min: number;
  precio_centavos: number;
  prioridad: number;
  vigente_desde: string | null;
  vigente_hasta: string | null;
  activa: boolean;
  resources: { nombre: string } | null;
};

/** Tarifas del local: activas primero, después por prioridad. Las inactivas se conservan como historial. */
export async function listarTarifas(ficha: FichaLocal): Promise<Tarifa[]> {
  const { data, error } = await supabase
    .from('pricing_rules')
    .select(COLUMNAS_TARIFA)
    .eq('venue_id', ficha.id)
    .order('activa', { ascending: false })
    .order('prioridad', { ascending: false })
    .order('creado_en');
  if (error) throw aErrorPanel(error);
  return ((data ?? []) as unknown as FilaTarifa[]).map((f) => ({
    id: f.id,
    canchaId: f.resource_id,
    cancha: f.resources?.nombre ?? 'Todas las canchas',
    etiqueta: f.etiqueta,
    dias: f.dias_semana ? f.dias_semana.map(Number) : null,
    desdeMin: f.desde_min,
    hastaMin: f.hasta_min,
    precioCentavos: Number(f.precio_centavos),
    prioridad: f.prioridad,
    vigenteDesde: f.vigente_desde,
    vigenteHasta: f.vigente_hasta,
    activa: f.activa,
  }));
}

/** Crea o actualiza una tarifa. El servidor valida permisos, franja y precio; no se borra: se desactiva. */
export async function guardarTarifa(ficha: FichaLocal, t: NuevaTarifa): Promise<void> {
  const etiqueta = t.etiqueta.trim();
  if (etiqueta.length < 2) throw new ErrorPanel('Ponele un nombre a la tarifa, por ejemplo "Tarde" o "Nocturna con luz".', 'validacion');
  if (!Number.isInteger(t.precioCentavos) || t.precioCentavos < 0) throw new ErrorPanel('El precio no es válido.', 'validacion');
  if (t.hastaMin <= t.desdeMin) throw new ErrorPanel('La franja tiene que terminar después de empezar.', 'validacion');
  const { error } = await supabase.rpc('guardar_tarifa', {
    p_venue_id: ficha.id,
    p_id: sinValor<string>(t.id),
    p_resource_id: sinValor<string>(t.canchaId),
    p_etiqueta: etiqueta,
    p_dias_semana: sinValor<number[]>(t.dias),
    p_desde_min: t.desdeMin,
    p_hasta_min: t.hastaMin,
    p_precio_centavos: t.precioCentavos,
    p_prioridad: t.prioridad,
    p_vigente_desde: sinValor<string>(t.vigenteDesde),
    p_vigente_hasta: sinValor<string>(t.vigenteHasta),
    p_activa: t.activa,
  });
  if (error) throw aErrorPanel(error);
}

/** Cuenta de cobro del local. Solo el titular la lee completa: el resto recibe vacío. */
export async function obtenerCuentaCobro(venueId: string): Promise<CuentaCobro> {
  const { data, error } = await supabase
    .from('venue_payment_accounts')
    .select('proveedor, cuenta_referencia')
    .eq('venue_id', venueId)
    .maybeSingle();
  if (error) throw aErrorPanel(error);
  return {
    proveedor: (data?.proveedor as ProveedorCobro | undefined) ?? null,
    referencia: data?.cuenta_referencia ?? '',
  };
}

/** Guarda alias o CBU y el medio de cobro. La base admite una sola cuenta por local. */
export async function guardarCuentaCobro(venueId: string, proveedor: ProveedorCobro, referencia: string): Promise<void> {
  const ref = referencia.trim();
  if (ref.length > 120) throw new ErrorPanel('El alias o CBU no puede superar los 120 caracteres.', 'validacion');
  const { error } = await supabase.rpc('guardar_cuenta_cobro', {
    p_venue_id: venueId,
    p_proveedor: proveedor,
    p_cuenta_referencia: ref === '' ? undefined : ref,
  });
  if (error) throw aErrorPanel(error);
}

/**
 * Cambia el porcentaje de seña. `actualizar_local` reemplaza todos sus campos, así que se leen
 * los actuales y se devuelven sin cambios: solo cambia la seña.
 */
export async function guardarSenaPorcentaje(venueId: string, porcentaje: number): Promise<void> {
  if (!Number.isInteger(porcentaje) || porcentaje < 0 || porcentaje > 100) {
    throw new ErrorPanel('La seña tiene que ser un número entero entre 0 y 100.', 'validacion');
  }
  const { data: actual, error: errorLectura } = await supabase
    .from('venues')
    .select('descripcion, cancelacion_horas, politica_cancelacion, amenities, fotos')
    .eq('id', venueId)
    .single();
  if (errorLectura) throw aErrorPanel(errorLectura);
  const { error } = await supabase.rpc('actualizar_local', {
    p_venue_id: venueId,
    p_descripcion: actual.descripcion,
    p_sena_porcentaje: porcentaje,
    p_cancelacion_horas: actual.cancelacion_horas,
    p_politica_cancelacion: actual.politica_cancelacion,
    p_amenities: actual.amenities,
    p_fotos: actual.fotos,
  });
  if (error) throw aErrorPanel(error);
}


// ---- Extras (catálogo y cargos por turno) ----

/** Catálogo del local: activos e inactivos. Los inactivos no se suman a turnos (ver SeccionExtras). */
export async function listarExtras(ficha: FichaLocal): Promise<Extra[]> {
  const { data, error } = await supabase
    .from('venue_extras')
    .select('id, nombre, precio_centavos, activo')
    .eq('venue_id', ficha.id)
    .order('nombre');
  if (error) throw aErrorPanel(error);
  return (data ?? []).map((e) => ({ id: e.id, nombre: e.nombre, precioCentavos: Number(e.precio_centavos), activo: e.activo }));
}

/** Crea o edita un extra. Cambiar el precio no altera los extras ya cargados en turnos. */
export async function guardarExtra(ficha: FichaLocal, datos: { id: string | null; nombre: string; precioCentavos: number; activo: boolean }): Promise<void> {
  const nombre = datos.nombre.trim();
  if (nombre.length < 1 || nombre.length > 60) throw new ErrorPanel('El nombre tiene entre 1 y 60 caracteres.', 'validacion');
  if (!Number.isInteger(datos.precioCentavos) || datos.precioCentavos < 0) throw new ErrorPanel('El precio no puede ser negativo.', 'validacion');
  const { error } = await supabase.rpc('guardar_extra', {
    p_venue_id: ficha.id,
    p_id: sinValor<string>(datos.id),
    p_nombre: nombre,
    p_precio_centavos: datos.precioCentavos,
    p_activo: datos.activo,
  });
  if (error) throw aErrorPanel(error);
}

/** Extras cargados en un turno. */
export async function listarExtrasDeTurno(turnoId: string): Promise<ExtraDeTurno[]> {
  const { data, error } = await supabase
    .from('booking_extras')
    .select('id, nombre_congelado, precio_congelado_centavos, cantidad')
    .eq('booking_id', turnoId)
    .order('creado_en');
  if (error) throw aErrorPanel(error);
  return (data ?? []).map((x) => ({ id: x.id, nombre: x.nombre_congelado, precioCentavos: Number(x.precio_congelado_centavos), cantidad: x.cantidad }));
}

/**
 * Suma un extra a un turno activo. El servidor congela precio y nombre y suma el total del turno.
 * Devuelve el monto agregado (precio × cantidad) para que la pantalla actualice el total.
 */
export async function agregarExtraTurno(turnoId: string, extraId: string, cantidad: number): Promise<number> {
  if (!Number.isInteger(cantidad) || cantidad < 1 || cantidad > 20) throw new ErrorPanel('La cantidad va de 1 a 20.', 'validacion');
  const { data, error } = await supabase.rpc('agregar_extra_reserva', { p_booking_id: turnoId, p_extra_id: extraId, p_cantidad: cantidad });
  if (error) {
    if (error.message === 'extra_no_disponible') throw new ErrorPanel('Ese extra ya no está disponible. Recargá la pantalla.', 'validacion');
    if (error.message === 'transicion_invalida') throw new ErrorPanel('Este turno ya no admite extras.', 'validacion');
    throw aErrorPanel(error);
  }
  return Number(data.precio_congelado_centavos) * cantidad;
}
