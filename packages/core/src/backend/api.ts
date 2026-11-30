// API tipada de Tuki sobre Supabase. Toda escritura pasa por funciones del servidor (RPC);
// las lecturas respetan la RLS (cada persona ve solo lo suyo o lo de su local).
import type { PermisosAdmin } from '../domain/admin';
import type { LiveSnapshot } from '../domain/live';
import type { CasoLista, Caso360 } from '../domain/soporte';
import type { Promo } from '../domain/marketing';
import type { Anuncio, AnunciosActivos } from '../domain/publicidad';
import type { ConfigPedido, DespachoObtenido, EventoWebhook, Flag, Tarifas, ZonasObtenidas } from '../domain/plataforma';
import type { AsientoMayor, ColaKyb, DatosFiscales, DocumentoComercio, EstadoCobro, LineaLiquidacion, ResumenFinanzas } from '../domain/finanzas';
import type { GrupoPedidosLocal, PaginaPedidosLocal, ReporteComercio, ResumenComercio } from '../domain/comercio';
import type { CalificacionMia, ResumenCalificaciones } from '../domain/calificaciones';
import type { BorradorDireccion, DireccionGuardada } from '../domain/direcciones';
import type { MisCupones } from '../domain/cupones';
import type { Notificacion } from '../domain/notificaciones';
import type { FranjaEditable, ModoPausa } from '../domain/horarios';
import type { FinanzasComercio } from '../domain/comercioFinanzas';
import type { EquipoLocal } from '../domain/equipo';
import { supabase } from './cliente';
import { SUPABASE_CLAVE_PUBLICABLE, SUPABASE_URL } from './config';
import { aErrorTuki } from './errores';
import { codigoAlta, type EstadoAlta, type FormularioAlta, type MetodoTitularidad, type SolicitudAlta } from '../domain/alta';
import type {
  Carrito,
  Caso,
  Contacto,
  Turno,
  EstadoCaso,
  EstadoPedido,
  Evento,
  Franja,
  Local,
  Pedido,
  Roles,
  TipoSolucion,
  MenuItem,
} from '../domain/types';

// ---------------------------------------------------------------- filas de la base
interface FilaMenu {
  local_id?: string;
  talles?: string[] | null;
  precios_talle?: Record<string, number> | null;
  talles_agotados?: string[] | null;
  id: string;
  nombre: string;
  descripcion: string;
  precio_centavos: number;
  vegetariano: boolean;
  porciones: number;
  disponible: boolean;
  imagen_url: string | null;
  categoria: string | null;
}
interface FilaServicio {
  id: string;
  nombre: string;
  descripcion: string;
  duracion_min: number;
  precio_centavos: number | null;
  activo: boolean;
}
interface FilaTurno {
  id: string;
  servicio_id: string;
  local_id: string;
  inicio: string;
  fin: string;
  estado: 'reservado' | 'cancelado';
  servicios: { nombre: string }[] | { nombre: string } | null;
  locales: { nombre: string }[] | { nombre: string } | null;
}
interface FilaLocal {
  id: string;
  nombre: string;
  rubro: string;
  barrio: string;
  referencia: string;
  ficticio: boolean;
  envio_propio?: boolean;
  barrios_envio: string[];
  envio_centavos: number;
  demora_min_min: number;
  demora_max_min: number;
  punto_retiro: string;
  horario: Franja[];
  pausado_hasta?: string | null;
  fuente: string;
  verificado_el: string;
  lat: number | null;
  lng: number | null;
  logo_url: string | null;
  contactos?: Contacto[] | null;
  servicios?: FilaServicio[];
  menu_items?: FilaMenu[];
  productos_total?: number | null;
  foto_destacada?: string | null;
  guia_talles?: { titulo?: string; columnas: string[]; filas: string[][] } | null;
  logo_redondo?: boolean | null;
  reserva_turnos?: boolean | null;
}
// Solo las columnas que usa la app (menos datos por carga; las inactivas se filtran por RLS).
// Ficha completa con su carta (solo para pantallas del comercio y administración).
const COLUMNAS_LOCAL_COMPLETO = 'id, nombre, rubro, barrio, referencia, ficticio, envio_propio, barrios_envio, envio_centavos, demora_min_min, demora_max_min, punto_retiro, horario, pausado_hasta, fuente, verificado_el, lat, lng, logo_url, contactos, menu_items(id, nombre, descripcion, precio_centavos, vegetariano, porciones, disponible, imagen_url, categoria, talles), servicios(id, nombre, descripcion, duracion_min, precio_centavos, activo)';
interface FilaEvento {
  ocurrido_en: string;
  autor: string;
  texto: string;
}
interface FilaPedido {
  envio_propio?: boolean;
  id: string;
  local_id: string;
  entrega: 'envio' | 'retiro';
  barrio: string;
  punto_retiro: string;
  direccion: string | null;
  direccion_referencia: string | null;
  comida_centavos: number;
  envio_centavos: number;
  propina_centavos: number;
  descuento_centavos?: number;
  service_fee?: number;
  surge_multiplier?: number;
  total_centavos: number;
  demora_min_min: number;
  demora_max_min: number;
  ventana_desde: string;
  ventana_hasta: string;
  estado: EstadoPedido;
  pago_id: string;
  pago_estado: 'pendiente' | 'cobrado';
  creado_en: string;
  actualizado_en: string;
  locales?: { nombre: string } | null;
  pedido_lineas?: { talle?: string | null; item_id: string; nombre: string; cantidad: number; precio_centavos: number; subtotal_centavos: number }[];
  pedido_eventos?: FilaEvento[];
}
interface FilaCaso {
  id: string;
  pedido_id: string;
  estado: EstadoCaso;
  solicitud: TipoSolucion;
  explicacion: string;
  operador_nombre: string | null;
  operador_rol: string | null;
  proxima_actualizacion: string | null;
  solucion_tipo: TipoSolucion | null;
  solucion_monto_centavos: number | null;
  solucion_pago_id: string | null;
  solucion_aplicada_en: string | null;
  solucion_acreditada_en: string | null;
  solucion_devuelto_por: string | null;
  creado_en: string;
  caso_items?: { item_id: string; nombre: string; cantidad: number; subtotal_centavos: number }[];
  caso_eventos?: FilaEvento[];
}
interface FilaSolicitud {
  id: string;
  numero: number;
  nombre_comercial: string;
  metodo_titularidad: MetodoTitularidad;
  estado: EstadoAlta;
  created_at: string;
}

// ---------------------------------------------------------------- mapeos
const hhmm = (t: string | null) => (t ? t.slice(0, 5) : '');
const eventos = (xs: FilaEvento[] = []): Evento[] =>
  [...xs].sort((a, b) => a.ocurrido_en.localeCompare(b.ocurrido_en)).map((e) => ({ at: e.ocurrido_en, autor: e.autor, texto: e.texto }));

export function mapLocal(f: FilaLocal): Local {
  return {
    id: f.id,
    nombre: f.nombre,
    rubro: f.rubro,
    barrio: f.barrio,
    referencia: f.referencia,
    ficticio: f.ficticio,
    horario: Array.isArray(f.horario) ? f.horario : [],
    pausadoHasta: f.pausado_hasta ?? null,
    envioPropio: f.envio_propio === true,
    barriosEnvio: f.barrios_envio ?? [],
    envio: f.envio_centavos,
    demora: { min: f.demora_min_min, max: f.demora_max_min },
    puntoRetiro: f.punto_retiro,
    ubicacion: f.lat != null && f.lng != null ? { lat: f.lat, lng: f.lng } : null,
    logo: f.logo_url,
    contactos: Array.isArray(f.contactos) ? f.contactos : [],
    servicios: (f.servicios ?? []).map((s) => ({
      id: s.id,
      nombre: s.nombre,
      descripcion: s.descripcion,
      duracionMin: s.duracion_min,
      precio: s.precio_centavos,
      activo: s.activo,
    })),
    fuente: f.fuente,
    verificadoEl: f.verificado_el,
    menu: (f.menu_items ?? []).map(mapMenuItem).sort((a, b) => a.precio - b.precio),
    productosTotal: f.productos_total != null ? Number(f.productos_total) : (f.menu_items ?? []).length,
    fotoDestacada: f.foto_destacada ?? null,
    guiaTalles: f.guia_talles ?? null,
    logoRedondo: f.logo_redondo === true,
    reservaTurnos: f.reserva_turnos !== false,
  };
}

export function mapMenuItem(m: FilaMenu): MenuItem {
  return {
    id: m.id,
    localId: m.local_id,
    nombre: m.nombre,
    descripcion: m.descripcion,
    precio: m.precio_centavos,
    vegetariano: m.vegetariano,
    porciones: m.porciones,
    disponible: m.disponible,
    imagen: m.imagen_url,
    categoria: m.categoria,
    talles: m.talles ?? [],
    preciosTalle: m.precios_talle ?? {},
    tallesAgotados: m.talles_agotados ?? [],
  };
}

export function mapPedido(f: FilaPedido): Pedido {
  return {
    id: f.id,
    localId: f.local_id,
    localNombre: f.locales?.nombre ?? '',
    creadoEn: f.creado_en,
    actualizadoEn: f.actualizado_en,
    envioPropio: f.envio_propio === true,
    entrega: f.entrega,
    barrio: f.barrio,
    puntoRetiro: f.punto_retiro,
    direccion: f.direccion,
    referencia: f.direccion_referencia,
    lineas: (f.pedido_lineas ?? []).map((l) => ({
      itemId: l.item_id,
      nombre: l.nombre,
      talle: l.talle ?? undefined,
      cantidad: l.cantidad,
      precio: l.precio_centavos,
      subtotal: l.subtotal_centavos,
    })),
    comida: f.comida_centavos,
    envio: f.envio_centavos,
    propina: f.propina_centavos,
    descuento: f.descuento_centavos ?? 0,
    servicio: Math.round(Number(f.service_fee ?? 0) * 100),
    recargoLluvia: Number(f.surge_multiplier ?? 1),
    total: f.total_centavos,
    demora: { min: f.demora_min_min, max: f.demora_max_min },
    ventana: { desde: hhmm(f.ventana_desde), hasta: hhmm(f.ventana_hasta) },
    pago: { id: f.pago_id, estado: f.pago_estado, medio: 'efectivo' },
    estado: f.estado,
    eventos: eventos(f.pedido_eventos),
  };
}

export function mapCaso(f: FilaCaso): Caso {
  return {
    id: f.id,
    pedidoId: f.pedido_id,
    creadoEn: f.creado_en,
    estado: f.estado,
    items: (f.caso_items ?? []).map((i) => ({ itemId: i.item_id, nombre: i.nombre, cantidad: i.cantidad, subtotal: i.subtotal_centavos })),
    explicacion: f.explicacion,
    solicitud: f.solicitud,
    solucion:
      f.solucion_tipo && f.solucion_aplicada_en
        ? {
            tipo: f.solucion_tipo,
            monto: f.solucion_monto_centavos ?? 0,
            aplicadaEn: f.solucion_aplicada_en,
            pagoId: f.solucion_pago_id ?? '',
            acreditadoEn: f.solucion_acreditada_en,
            devueltoPor: f.solucion_devuelto_por,
          }
        : null,
    operador: f.operador_nombre ? { nombre: f.operador_nombre, rol: f.operador_rol ?? 'Atención Tuki' } : null,
    proximaActualizacion: f.proxima_actualizacion ? hhmm(f.proxima_actualizacion) : null,
    eventos: eventos(f.caso_eventos),
  };
}

function mapSolicitud(f: FilaSolicitud): SolicitudAlta {
  return {
    id: f.id,
    numero: f.numero,
    codigo: codigoAlta(f.numero),
    nombreComercial: f.nombre_comercial,
    metodo: f.metodo_titularidad,
    estado: f.estado,
    creadaEn: f.created_at,
  };
}

async function ejecutar<T>(p: PromiseLike<{ data: T | null; error: unknown }>): Promise<T> {
  let res: { data: T | null; error: unknown };
  try {
    res = await p;
  } catch (e) {
    throw aErrorTuki(e);
  }
  if (res.error) throw aErrorTuki(res.error);
  return res.data as T;
}

const SELECT_PEDIDO = '*, locales(nombre), pedido_lineas(*), pedido_eventos(ocurrido_en, autor, texto)';
const SELECT_CASO = '*, caso_items(*), caso_eventos(ocurrido_en, autor, texto)';

// ---------------------------------------------------------------- catálogo (público)
// La lista de locales no trae cartas: solo datos del local, cantidad de productos, una foto y turnos.
export async function obtenerCatalogo(): Promise<Local[]> {
  const filas = await ejecutar<FilaLocal[]>(supabase.rpc('catalogo_locales'));
  return filas.map(mapLocal);
}

export interface PaginaMenu {
  total: number;
  items: MenuItem[];
}

/** Una página de la carta de un local. Filtra en el servidor: categoría (con subcategorías), texto y vegetarianos. */
export async function obtenerMenuLocal(
  localId: string,
  opciones: { categoria?: string | null; texto?: string; vegetariano?: boolean; desde?: number; limite?: number } = {},
): Promise<PaginaMenu> {
  const r = await ejecutar<{ total: number; items: FilaMenu[] }>(
    supabase.rpc('menu_de_local', {
      p_local: localId,
      p_categoria: opciones.categoria ?? undefined,
      p_texto: opciones.texto?.trim() || undefined,
      p_vegetariano: opciones.vegetariano ?? false,
      p_desde: opciones.desde ?? 0,
      p_limite: opciones.limite ?? 24,
    }),
  );
  return { total: Number(r.total), items: (r.items ?? []).map(mapMenuItem) };
}

export interface CategoriaLocal {
  categoria: string;
  total: number;
  vegetarianos: number;
}

export async function obtenerCategoriasLocal(localId: string): Promise<CategoriaLocal[]> {
  const filas = await ejecutar<{ categoria: string; total: number; vegetarianos: number }[]>(supabase.rpc('categorias_de_local', { p_local: localId }));
  return filas.map((f) => ({ categoria: f.categoria, total: Number(f.total), vegetarianos: Number(f.vegetarianos) }));
}

/** Productos puntuales (carrito, plato, pedido para repetir). */
export async function obtenerProductos(ids: string[]): Promise<MenuItem[]> {
  if (ids.length === 0) return [];
  const filas = await ejecutar<FilaMenu[]>(supabase.rpc('productos_por_id', { p_ids: ids }));
  return filas.map(mapMenuItem);
}

/** Productos que coinciden con el texto en todos los locales. Trae solo lo que coincide. */
export async function buscarProductos(texto: string): Promise<MenuItem[]> {
  const q = texto.trim();
  if (q.length < 2) return [];
  const filas = await ejecutar<FilaMenu[]>(supabase.rpc('buscar_productos', { p_texto: q, p_limite: 60 }));
  return filas.map(mapMenuItem);
}

// ---------------------------------------------------------------- pedidos
export async function crearPedido(carrito: Carrito, intentoId: string, cupon?: string): Promise<Pedido> {
  const fila = await ejecutar<FilaPedido>(
    supabase.rpc('crear_pedido', {
      p_intento_id: intentoId,
      p_local_id: carrito.localId,
      p_lineas: carrito.lineas.filter((l) => l.cantidad > 0).map((l) => ({ item_id: l.itemId, cantidad: l.cantidad, talle: l.talle ?? null })),
      p_entrega: carrito.entrega,
      p_barrio: carrito.entrega === 'envio' ? carrito.barrio : null,
      p_direccion: carrito.entrega === 'envio' ? carrito.direccion.trim() : null,
      p_referencia: carrito.entrega === 'envio' ? carrito.referencia.trim() || null : null,
      p_propina_centavos: carrito.propina,
      p_cupon: cupon || undefined,
    }),
  );
  return obtenerPedido(fila.id);
}

/** Cuánto descuenta un cupón con lo que hay en el carrito. El descuento definitivo lo calcula el servidor al confirmar. */
export async function validarCupon(codigo: string, carrito: Carrito): Promise<{ codigo: string; nombre: string; descuento: number }> {
  const r = await ejecutar<{ codigo: string; nombre: string; descuento_centavos: number }>(
    supabase.rpc('validar_cupon', {
      p_codigo: codigo,
      p_local_id: carrito.localId,
      p_lineas: carrito.lineas.filter((l) => l.cantidad > 0).map((l) => ({ item_id: l.itemId, cantidad: l.cantidad, talle: l.talle ?? null })),
      p_entrega: carrito.entrega,
    }),
  );
  return { codigo: r.codigo, nombre: r.nombre, descuento: r.descuento_centavos };
}

export async function obtenerPedido(id: string): Promise<Pedido> {
  const fila = await ejecutar<FilaPedido | null>(supabase.from('pedidos').select(SELECT_PEDIDO).eq('id', id).maybeSingle());
  if (!fila) throw aErrorTuki({ code: 'P0002', message: 'No encontramos ese pedido.' });
  return mapPedido(fila);
}

export async function misPedidos(userId: string): Promise<Pedido[]> {
  const filas = await ejecutar<FilaPedido[]>(
    supabase.from('pedidos').select(SELECT_PEDIDO).eq('cliente_id', userId).order('creado_en', { ascending: false }).limit(50),
  );
  return filas.map(mapPedido);
}

export async function pedidosDelLocal(localId: string): Promise<Pedido[]> {
  const filas = await ejecutar<FilaPedido[]>(
    supabase.from('pedidos').select(SELECT_PEDIDO).eq('local_id', localId).order('creado_en', { ascending: false }).limit(100),
  );
  return filas.map(mapPedido);
}

export async function avanzarPedido(id: string, desde: EstadoPedido): Promise<void> {
  await ejecutar(supabase.rpc('avanzar_pedido', { p_pedido_id: id, p_desde: desde }));
}

// ---------------------------------------------------------------- reclamos
export async function abrirCaso(
  pedidoId: string,
  faltantes: { itemId: string; cantidad: number }[],
  solicitud: TipoSolucion,
  explicacion: string,
): Promise<Caso> {
  const fila = await ejecutar<FilaCaso>(
    supabase.rpc('abrir_caso', {
      p_pedido_id: pedidoId,
      p_faltantes: faltantes.filter((f) => f.cantidad > 0).map((f) => ({ item_id: f.itemId, cantidad: f.cantidad })),
      p_solicitud: solicitud,
      p_explicacion: explicacion.trim(),
    }),
  );
  return obtenerCaso(fila.id);
}

export async function obtenerCaso(id: string): Promise<Caso> {
  const fila = await ejecutar<FilaCaso | null>(supabase.from('casos').select(SELECT_CASO).eq('id', id).maybeSingle());
  if (!fila) throw aErrorTuki({ code: 'P0002', message: 'No encontramos ese reclamo.' });
  return mapCaso(fila);
}

// ---------------------------------------------------------------- turnos
function mapTurno(f: FilaTurno): Turno {
  return {
    id: f.id,
    servicioId: f.servicio_id,
    localId: f.local_id,
    inicio: f.inicio,
    fin: f.fin,
    estado: f.estado,
    servicioNombre: (Array.isArray(f.servicios) ? f.servicios[0]?.nombre : f.servicios?.nombre) ?? 'Servicio',
    localNombre: (Array.isArray(f.locales) ? f.locales[0]?.nombre : f.locales?.nombre) ?? 'Local',
  };
}

export async function turnosLibres(servicioId: string): Promise<{ inicio: string; fin: string }[]> {
  return ejecutar<{ inicio: string; fin: string }[]>(supabase.rpc('turnos_libres', { p_servicio: servicioId, p_dias: 7 }));
}

export async function reservarTurno(servicioId: string, inicio: string): Promise<Turno> {
  const fila = await ejecutar<FilaTurno>(supabase.rpc('reservar_turno', { p_servicio: servicioId, p_inicio: inicio }));
  return mapTurno({ ...fila, servicios: null, locales: null });
}

export async function cancelarTurno(id: string): Promise<void> {
  await ejecutar(supabase.rpc('cancelar_turno', { p_id: id }));
}

export async function misTurnos(): Promise<Turno[]> {
  const filas = await ejecutar<FilaTurno[]>(
    supabase.from('turnos').select('id, servicio_id, local_id, inicio, fin, estado, servicios(nombre), locales(nombre)').order('inicio', { ascending: false }).limit(50),
  );
  return filas.map(mapTurno);
}

export async function misCasos(userId: string): Promise<Caso[]> {
  const filas = await ejecutar<FilaCaso[]>(
    supabase.from('casos').select(SELECT_CASO).eq('cliente_id', userId).order('creado_en', { ascending: false }).limit(50),
  );
  return filas.map(mapCaso);
}

export async function casosDelLocal(localId: string): Promise<Caso[]> {
  const filas = await ejecutar<FilaCaso[]>(
    supabase
      .from('casos')
      .select(`${SELECT_CASO}, pedidos!inner(local_id)`)
      .eq('pedidos.local_id', localId)
      .order('creado_en', { ascending: false })
      .limit(50),
  );
  return filas.map(mapCaso);
}

export async function casosDeAtencion(): Promise<Caso[]> {
  const filas = await ejecutar<FilaCaso[]>(
    supabase.from('casos').select(SELECT_CASO).order('creado_en', { ascending: false }).limit(100),
  );
  return filas.map(mapCaso);
}

export type AccionCaso =
  | { tipo: 'tomar' }
  | { tipo: 'aplicar' }
  | { tipo: 'confirmar_reposicion' }
  | { tipo: 'registrar_reintegro'; devueltoPor: string }
  | { tipo: 'reabrir' };

export async function accionCaso(casoId: string, accion: AccionCaso): Promise<void> {
  switch (accion.tipo) {
    case 'tomar':
      await ejecutar(supabase.rpc('tomar_caso', { p_caso_id: casoId }));
      return;
    case 'aplicar':
      await ejecutar(supabase.rpc('aplicar_solucion', { p_caso_id: casoId }));
      return;
    case 'confirmar_reposicion':
      await ejecutar(supabase.rpc('confirmar_reposicion', { p_caso_id: casoId }));
      return;
    case 'registrar_reintegro':
      await ejecutar(supabase.rpc('registrar_reintegro', { p_caso_id: casoId, p_devuelto_por: accion.devueltoPor }));
      return;
    case 'reabrir':
      await ejecutar(supabase.rpc('reabrir_caso', { p_caso_id: casoId }));
      return;
  }
}

// ---------------------------------------------------------------- equipo y alta
export async function misRoles(): Promise<Roles> {
  const data = await ejecutar<{ operador: boolean; locales: { id: string; nombre: string; rol?: 'encargado' | 'staff' }[] }>(supabase.rpc('mis_roles'));
  return { operador: !!data?.operador, locales: data?.locales ?? [] };
}

export async function permisosAdmin(): Promise<PermisosAdmin | null> {
  return ejecutar<PermisosAdmin | null>(supabase.rpc('admin_mis_permisos'));
}

export async function opsLiveSnapshot(): Promise<LiveSnapshot> {
  return ejecutar<LiveSnapshot>(supabase.rpc('ops_live_snapshot'));
}
// ---------------------------------------------------------------- finanzas (importes en pesos con decimales)
export async function opsFinanzasResumen(desde: string, hasta: string): Promise<ResumenFinanzas> {
  return ejecutar<ResumenFinanzas>(supabase.rpc('ops_finanzas_resumen', { p_desde: desde, p_hasta: hasta }));
}
export async function opsRegistrarDeposito(repartidor: string, monto: number, nota: string): Promise<void> {
  await ejecutar(supabase.rpc('ops_registrar_deposito', { p_repartidor: repartidor, p_monto: monto, p_nota: nota || undefined }));
}
export async function opsAjusteManual(parte: 'merchant' | 'rider', parteId: string, monto: number, motivo: string): Promise<void> {
  await ejecutar(supabase.rpc('ops_ajuste_manual', { p_parte: parte, p_parte_id: parteId, p_monto: monto, p_motivo: motivo }));
}
export async function opsCrearLiquidacion(desde: string, hasta: string): Promise<string> {
  return ejecutar<string>(supabase.rpc('ops_crear_liquidacion', { p_desde: desde, p_hasta: hasta }));
}
export async function opsLiquidacionDetalle(id: string): Promise<LineaLiquidacion[]> {
  return ejecutar<LineaLiquidacion[]>(supabase.rpc('ops_liquidacion_detalle', { p_id: id }));
}
export async function opsActualizarLiquidacion(id: string, estado: string, referencia: string): Promise<void> {
  await ejecutar(supabase.rpc('ops_actualizar_liquidacion', { p_id: id, p_estado: estado, p_referencia: referencia || undefined }));
}
export async function opsLibroMayor(pedido: string | null): Promise<AsientoMayor[]> {
  return ejecutar<AsientoMayor[]>(supabase.rpc('ops_libro_mayor', { p_pedido: pedido ?? undefined, p_limite: 100 }));
}

export async function opsObtenerFiscal(local: string): Promise<DatosFiscales | null> {
  return ejecutar<DatosFiscales | null>(supabase.rpc('ops_obtener_fiscal', { p_local: local }));
}
export async function opsGuardarFiscal(local: string, razonSocial: string, cuit: string, comision: number): Promise<void> {
  await ejecutar(supabase.rpc('ops_guardar_fiscal', { p_local: local, p_razon_social: razonSocial, p_cuit: cuit, p_comision: comision }));
}

export async function opsGuardarBanco(local: string, titular: string, cbu: string, alias: string): Promise<void> {
  await ejecutar(supabase.rpc('ops_guardar_banco', { p_local: local, p_titular: titular, p_cbu: cbu, p_alias: alias }));
}
export async function opsResolverKyb(local: string, estado: string, motivo: string): Promise<void> {
  await ejecutar(supabase.rpc('ops_resolver_kyb', { p_local: local, p_estado: estado, p_motivo: motivo || undefined }));
}
export async function opsKybLista(estado: string | null): Promise<ColaKyb> {
  return ejecutar<ColaKyb>(supabase.rpc('ops_kyb_lista', { p_estado: estado ?? undefined }));
}
export async function opsComerciosCobro(): Promise<EstadoCobro[]> {
  return ejecutar<EstadoCobro[]>(supabase.rpc('ops_comercios_cobro'));
}

// ---------------------------------------------------------------- soporte
export async function opsCasosLista(filtro: 'abiertos' | 'resueltos' | 'todos'): Promise<CasoLista[]> {
  return ejecutar<CasoLista[]>(supabase.rpc('ops_casos_lista', { p_filtro: filtro }));
}
export async function opsCaso360(id: string): Promise<Caso360 | null> {
  return ejecutar<Caso360 | null>(supabase.rpc('ops_caso_360', { p_caso: id }));
}
// ---------------------------------------------------------------- marketing
export async function opsCasoCompensar(caso: string, monto: number, dias: number): Promise<string> {
  return ejecutar<string>(supabase.rpc('ops_caso_compensar', { p_caso: caso, p_monto: monto, p_dias: dias }));
}
export async function opsAdsLista(): Promise<Anuncio[]> {
  return ejecutar<Anuncio[]>(supabase.rpc('ops_ads_lista'));
}
export async function opsAdGuardar(id: string | null, datos: Record<string, unknown>): Promise<string> {
  return ejecutar<string>(supabase.rpc('ops_ad_guardar', { p_id: (id ?? null) as string, p: datos }));
}
export async function opsAdEstado(id: string, activo: boolean): Promise<void> {
  await ejecutar(supabase.rpc('ops_ad_estado', { p_id: id, p_activo: activo }));
}
export async function anunciosActivos(): Promise<AnunciosActivos> {
  return ejecutar<AnunciosActivos>(supabase.rpc('anuncios_activos'));
}
/** Cuenta una vista o un toque. Si falla no se molesta al cliente. */
export async function anuncioEvento(id: string, tipo: 'impresion' | 'clic'): Promise<void> {
  try {
    await supabase.rpc('anuncio_evento', { p_id: id, p_tipo: tipo });
  } catch {
    /* sin conexión: no importa */
  }
}
export async function opsPromosLista(): Promise<Promo[]> {
  return ejecutar<Promo[]>(supabase.rpc('ops_promos_lista'));
}
export async function opsPromoGuardar(id: string | null, datos: Record<string, unknown>): Promise<string> {
  return ejecutar<string>(supabase.rpc('ops_promo_guardar', { p_id: (id ?? null) as string, p_datos: datos }));
}
export async function opsPromoEstado(id: string, estado: string): Promise<void> {
  await ejecutar(supabase.rpc('ops_promo_estado', { p_id: id, p_estado: estado }));
}

// ---------------------------------------------------------------- plataforma
export async function configPedido(local: string, barrio?: string): Promise<ConfigPedido> {
  return ejecutar<ConfigPedido>(supabase.rpc('config_pedido', { p_local: local, p_barrio: barrio || undefined }));
}
export async function opsZonasLista(): Promise<ZonasObtenidas> {
  return ejecutar<ZonasObtenidas>(supabase.rpc('ops_zonas_lista'));
}
export async function opsZonaGuardar(id: string | null, nombre: string, recargo: number, activa: boolean): Promise<string> {
  return ejecutar<string>(supabase.rpc('ops_zona_guardar', { p_id: (id ?? null) as string, p_nombre: nombre, p_recargo: recargo, p_activa: activa }));
}
export async function opsZonaBarrios(zona: string, barrios: string[]): Promise<void> {
  await ejecutar(supabase.rpc('ops_zona_barrios', { p_zona: zona, p_barrios: barrios }));
}
export async function opsBarrioActivo(barrio: string, activo: boolean): Promise<void> {
  await ejecutar(supabase.rpc('ops_barrio_activo', { p_barrio: barrio, p_activo: activo }));
}
export async function opsFlagsLista(): Promise<Flag[]> {
  return ejecutar<Flag[]>(supabase.rpc('ops_flags_lista'));
}
export async function opsFlagSet(clave: string, activo: boolean): Promise<void> {
  await ejecutar(supabase.rpc('ops_flag_set', { p_clave: clave, p_activo: activo }));
}
export async function opsFlagExcepcion(clave: string, comercio: string, activo: boolean | null): Promise<void> {
  await ejecutar(supabase.rpc('ops_flag_excepcion', { p_clave: clave, p_comercio: comercio, p_activo: activo }));
}
export async function opsTarifasObtener(): Promise<Tarifas> {
  return ejecutar<Tarifas>(supabase.rpc('ops_tarifas_obtener'));
}
export async function opsServicioGuardar(pct: number, minimo: number, maximo: number | null): Promise<void> {
  await ejecutar(supabase.rpc('ops_servicio_guardar', { p_pct: pct, p_minimo: minimo, p_maximo: maximo }));
}
export async function opsLluviaGuardar(multiplicador: number): Promise<void> {
  await ejecutar(supabase.rpc('ops_lluvia_guardar', { p_multiplicador: multiplicador }));
}
export async function opsDespachoObtener(): Promise<DespachoObtenido> {
  return ejecutar<DespachoObtenido>(supabase.rpc('ops_despacho_obtener'));
}
export async function opsDespachoGuardar(datos: Record<string, unknown>): Promise<number> {
  return ejecutar<number>(supabase.rpc('ops_despacho_guardar', { p: datos }));
}
export async function opsWebhooksLista(estado: string | null, proveedor: string | null): Promise<{ total: number; filas: EventoWebhook[] }> {
  return ejecutar<{ total: number; filas: EventoWebhook[] }>(supabase.rpc('ops_webhooks_lista', { p_estado: estado ?? undefined, p_proveedor: proveedor ?? undefined }));
}

// ---------------------------------------------------------------- documentación de comercios (Storage privado)
export async function opsDocsLista(local: string): Promise<DocumentoComercio[]> {
  return ejecutar<DocumentoComercio[]>(supabase.rpc('ops_docs_lista', { p_local: local }));
}
/** Sube el archivo al bucket privado y lo registra en el comercio. Solo web (usa el archivo elegido en el navegador). */
export async function subirDocumento(local: string, tipo: string, archivo: { name: string; type: string; size: number }): Promise<void> {
  const { nombreSeguro } = await import('../domain/finanzas');
  const path = `${local}/${Date.now()}-${nombreSeguro(archivo.name)}`;
  const { error } = await supabase.storage.from('kyb-docs').upload(path, archivo as unknown as Blob, { contentType: archivo.type, upsert: false });
  if (error) throw aErrorTuki(error);
  await ejecutar(supabase.rpc('ops_doc_registrar', { p_local: local, p_tipo: tipo, p_nombre: archivo.name, p_path: path, p_mime: archivo.type, p_size: archivo.size }));
}
/** Dirección temporal (60 segundos) para abrir un documento. */
export async function urlDocumento(path: string): Promise<string> {
  const { data, error } = await supabase.storage.from('kyb-docs').createSignedUrl(path, 60);
  if (error || !data) throw aErrorTuki(error ?? new Error('No se pudo abrir el documento'));
  return data.signedUrl;
}

export async function opsCancelarPedido(pedido: string, motivo: string, responsable: string, nota: string): Promise<void> {
  await ejecutar(supabase.rpc('ops_cancelar_pedido', { p_pedido: pedido, p_motivo: motivo, p_responsable: responsable, p_nota: nota || undefined }));
}
export async function opsReasignarRepartidor(pedido: string, repartidor: string, motivo: string): Promise<void> {
  await ejecutar(supabase.rpc('ops_reasignar_repartidor', { p_pedido: pedido, p_repartidor: repartidor, p_motivo: motivo }));
}
/** Posición del repartidor. El servidor solo la guarda si está disponible o con una entrega en curso. */
export async function reportarUbicacion(u: { lat: number; lng: number; precision?: number; rumbo?: number; velocidad?: number }): Promise<void> {
  await ejecutar(supabase.rpc('reportar_ubicacion', { p_lat: u.lat, p_lng: u.lng, p_precision: u.precision, p_rumbo: u.rumbo, p_velocidad: u.velocidad }));
}
export async function dejarDeCompartirUbicacion(): Promise<void> {
  await ejecutar(supabase.rpc('dejar_de_compartir_ubicacion'));
}

export async function canjearInvitacion(codigo: string): Promise<{ tipo: 'local' | 'operador'; nombre: string }> {
  const filas = await ejecutar<{ tipo: 'local' | 'operador'; local_id: string | null; nombre: string }[]>(
    supabase.rpc('canjear_invitacion', { p_codigo: codigo }),
  );
  const f = filas?.[0];
  if (!f) throw aErrorTuki({ code: 'P0001', message: 'El código no es válido o ya venció' });
  return { tipo: f.tipo, nombre: f.nombre };
}

export async function solicitarAlta(f: FormularioAlta): Promise<SolicitudAlta> {
  const fila = await ejecutar<FilaSolicitud>(
    supabase.rpc('solicitar_alta', {
      p_nombre_comercial: f.nombreComercial,
      p_rubro: f.rubro,
      p_barrio: f.barrio,
      p_direccion: f.direccion,
      p_referencia: f.referencia,
      p_horario_texto: f.horarioTexto,
      p_responsable_nombre: f.responsableNombre,
      p_metodo_titularidad: f.metodo,
    }),
  );
  return mapSolicitud(fila);
}

export async function misSolicitudesAlta(userId: string): Promise<SolicitudAlta[]> {
  const filas = await ejecutar<FilaSolicitud[]>(
    supabase
      .from('solicitudes_alta')
      .select('id, numero, nombre_comercial, metodo_titularidad, estado, created_at')
      .eq('solicitante_id', userId)
      .order('created_at', { ascending: false }),
  );
  return filas.map(mapSolicitud);
}

// ---------------------------------------------------------------- backoffice (solo Atención y personal del local)
export interface AltaAdmin {
  id: string;
  numero: number;
  codigo: string;
  nombreComercial: string;
  rubro: string;
  barrio: string;
  direccion: string;
  referencia: string;
  horarioTexto: string;
  responsableNombre: string;
  metodo: MetodoTitularidad;
  estado: EstadoAlta;
  motivoRechazo: string | null;
  creadaEn: string;
}

export interface ProductoAdmin {
  localId: string;
  localNombre: string;
  itemId: string;
  nombre: string;
  precio: number;
  disponible: boolean;
}

export async function listarAltas(estado: EstadoAlta | null = 'pendiente'): Promise<AltaAdmin[]> {
  const filas = await ejecutar<
    {
      id: string; numero: number; nombre_comercial: string; rubro: string; barrio: string; direccion: string;
      referencia: string; horario_texto: string; responsable_nombre: string; metodo_titularidad: MetodoTitularidad;
      estado: EstadoAlta; motivo_rechazo: string | null; created_at: string;
    }[]
  >(supabase.rpc('listar_altas', { p_estado: estado }));
  return filas.map((f) => ({
    id: f.id,
    numero: f.numero,
    codigo: codigoAlta(f.numero),
    nombreComercial: f.nombre_comercial,
    rubro: f.rubro,
    barrio: f.barrio,
    direccion: f.direccion,
    referencia: f.referencia,
    horarioTexto: f.horario_texto,
    responsableNombre: f.responsable_nombre,
    metodo: f.metodo_titularidad,
    estado: f.estado,
    motivoRechazo: f.motivo_rechazo,
    creadaEn: f.created_at,
  }));
}

export async function resolverAlta(id: string, estado: 'documentos_recibidos' | 'verificada' | 'rechazada', motivo?: string): Promise<void> {
  await ejecutar(supabase.rpc('resolver_alta', { p_id: id, p_estado: estado, p_motivo: motivo ?? null }));
}

export async function catalogoEditable(): Promise<ProductoAdmin[]> {
  const filas = await ejecutar<
    { local_id: string; local_nombre: string; item_id: string; nombre: string; precio_centavos: number; disponible: boolean }[]
  >(supabase.rpc('catalogo_editable'));
  return filas.map((f) => ({
    localId: f.local_id,
    localNombre: f.local_nombre,
    itemId: f.item_id,
    nombre: f.nombre,
    precio: f.precio_centavos,
    disponible: f.disponible,
  }));
}

export async function actualizarProducto(itemId: string, precio: number, disponible: boolean): Promise<void> {
  await ejecutar(supabase.rpc('actualizar_producto', { p_item_id: itemId, p_precio_centavos: precio, p_disponible: disponible }));
}

// ---------------------------------------------------------------- privacidad
export async function borrarMisDatos(): Promise<{ pedidosAnonimizados: number; casosAnonimizados: number }> {
  // La foto de perfil se borra antes que la cuenta (después ya no habría permiso sobre la carpeta).
  const { data } = await supabase.auth.getUser();
  if (data.user && !data.user.is_anonymous) await supabase.storage.from('avatares').remove([RUTA_FOTO(data.user.id)]);
  const r = await ejecutar<{ pedidos_anonimizados: number; casos_anonimizados: number }>(supabase.rpc('borrar_mis_datos'));
  return { pedidosAnonimizados: r.pedidos_anonimizados, casosAnonimizados: r.casos_anonimizados };
}

// ---------------------------------------------------------------- favoritos (requisito 034)
export async function misFavoritos(): Promise<string[]> {
  const filas = await ejecutar<{ local_id: string }[]>(supabase.from('favoritos').select('local_id').order('creado_en', { ascending: false }));
  return filas.map((f) => f.local_id);
}

/** Devuelve true si quedó guardado, false si se quitó. */
export async function alternarFavorito(localId: string): Promise<boolean> {
  return ejecutar<boolean>(supabase.rpc('alternar_favorito', { p_local_id: localId }));
}

// ---------------------------------------------------------------- cuenta con email
export interface Cuenta {
  anonima: boolean;
  email: string | null;
  emailPendiente: string | null;
}

export async function miCuenta(): Promise<Cuenta> {
  const { data, error } = await supabase.auth.getUser();
  if (error) throw error;
  const u = data.user;
  return { anonima: !!u?.is_anonymous, email: u?.email ?? null, emailPendiente: (u as { new_email?: string } | null)?.new_email ?? null };
}

/** Sesión sin cuenta → cuenta con email. Mantiene el mismo usuario (pedidos, favoritos y turnos). */
export async function guardarCuentaConEmail(email: string, volverA: string | undefined): Promise<void> {
  const { error } = await supabase.auth.updateUser({ email }, { emailRedirectTo: volverA });
  if (error) throw error;
}

export interface Perfil {
  nombre: string;
  apellido: string;
  telefono: string;
  /** URL pública de la foto (con versión), o null. */
  fotoUrl?: string | null;
  /** AAAA-MM-DD, opcional. */
  nacimiento?: string | null;
}

type PerfilFila = { nombre: string; apellido: string; telefono: string; foto_url?: string | null; nacimiento?: string | null };
const aPerfil = (r: PerfilFila | null): Perfil | null =>
  r ? { nombre: r.nombre, apellido: r.apellido, telefono: r.telefono, fotoUrl: r.foto_url ?? null, nacimiento: r.nacimiento ?? null } : null;

export async function miPerfil(): Promise<Perfil | null> {
  return aPerfil(await ejecutar<PerfilFila | null>(supabase.rpc('mi_perfil')));
}

/** Editar el perfil. Si la cuenta no tenía perfil todavía, hay que aceptar los términos. */
export async function actualizarPerfil(p: { nombre: string; apellido: string; telefono: string; nacimiento: string | null }, aceptaTerminos = false): Promise<Perfil> {
  const r = await ejecutar<PerfilFila>(
    supabase.rpc('actualizar_perfil', {
      p_nombre: p.nombre, p_apellido: p.apellido, p_telefono: p.telefono,
      p_nacimiento: p.nacimiento as string, // null explícito: borra la fecha
      p_acepta_terminos: aceptaTerminos,
    }),
  );
  return aPerfil(r)!;
}

const RUTA_FOTO = (uid: string) => `${uid}/perfil.jpg`;

/** Sube la foto ya recortada y comprimida (JPEG de 400 px) y la deja como foto del perfil. */
export async function subirFotoPerfil(archivo: Blob | ArrayBuffer): Promise<Perfil> {
  const { data } = await supabase.auth.getUser();
  if (!data.user) throw new Error('Necesitás una sesión');
  const { error } = await supabase.storage.from('avatares').upload(RUTA_FOTO(data.user.id), archivo, { contentType: 'image/jpeg', upsert: true, cacheControl: '31536000' });
  if (error) throw error;
  return aPerfil(await ejecutar<PerfilFila>(supabase.rpc('guardar_foto_perfil', { p_quitar: false })))!;
}

export async function quitarFotoPerfil(): Promise<Perfil> {
  const { data } = await supabase.auth.getUser();
  if (data.user) await supabase.storage.from('avatares').remove([RUTA_FOTO(data.user.id)]);
  return aPerfil(await ejecutar<PerfilFila>(supabase.rpc('guardar_foto_perfil', { p_quitar: true })))!;
}

/** Nombre, apellido y celular (el servidor valida y normaliza el celular a +549…). */
export async function guardarPerfil(p: Perfil, aceptaTerminos: boolean): Promise<Perfil> {
  return ejecutar<Perfil>(
    supabase.rpc('guardar_perfil', { p_nombre: p.nombre, p_apellido: p.apellido, p_telefono: p.telefono, p_acepta_terminos: aceptaTerminos }),
  );
}

/** ¿El servidor crea cuentas sin pedir confirmar el email? (Auth → "Confirm email" apagado). */
async function cuentasAlInstante(): Promise<boolean> {
  try {
    const r = await fetch(`${SUPABASE_URL}/auth/v1/settings`, { headers: { apikey: SUPABASE_CLAVE_PUBLICABLE } });
    if (!r.ok) return false;
    return (await r.json()).mailer_autoconfirm === true;
  } catch {
    return false;
  }
}

/** Sesión sin cuenta → cuenta con email y contraseña, sin perder lo que se hizo sin cuenta.
 *  - Si el servidor crea cuentas al instante: signUp + traspaso de pedidos, favoritos, turnos… (token de un solo uso).
 *  - Si pide confirmar el email: la sesión sin cuenta pasa a ser la cuenta cuando la persona toca el enlace.
 *  Devuelve 'lista' si quedó creada, o 'confirmar' si falta tocar el enlace del email. */
export async function crearCuentaConClave(email: string, clave: string, volverA: string | undefined, perfil: Perfil, aceptaTerminos: boolean): Promise<'lista' | 'confirmar'> {
  if (await cuentasAlInstante()) {
    const token = await ejecutar<string>(supabase.rpc('preparar_traspaso'));
    const { data, error } = await supabase.auth.signUp({ email, password: clave, options: { emailRedirectTo: volverA } });
    if (error) throw error;
    if (data.session) {
      await ejecutar<number>(supabase.rpc('completar_traspaso', { p_token: token }));
      await guardarPerfil(perfil, aceptaTerminos);
      return 'lista';
    }
    return 'confirmar';
  }
  await guardarPerfil(perfil, aceptaTerminos);
  const { data, error } = await supabase.auth.updateUser({ email, password: clave }, { emailRedirectTo: volverA });
  if (error) throw error;
  return data.user?.email?.toLowerCase() === email.toLowerCase() && !data.user?.is_anonymous ? 'lista' : 'confirmar';
}

export async function entrarConClave(email: string, clave: string): Promise<void> {
  const { error } = await supabase.auth.signInWithPassword({ email, password: clave });
  if (error) throw error;
}

export interface TurnoComercio {
  id: string;
  inicio: string;
  fin: string;
  estado: 'reservado' | 'cancelado';
  creadoEn: string;
  servicio: string;
  cliente: string | null;
  telefono: string | null;
}

/** Turnos del local (próximos y de la última semana), con nombre y celular del cliente si tiene cuenta. */
export async function comercioTurnos(localId: string): Promise<TurnoComercio[]> {
  const filas = await ejecutar<{ id: string; inicio: string; fin: string; estado: 'reservado' | 'cancelado'; creado_en: string; servicio: string; cliente: string | null; telefono: string | null }[]>(
    supabase.rpc('comercio_turnos', { p_local: localId }),
  );
  return filas.map((f) => ({ id: f.id, inicio: f.inicio, fin: f.fin, estado: f.estado, creadoEn: f.creado_en, servicio: f.servicio, cliente: f.cliente, telefono: f.telefono }));
}

/** Olvidé mi contraseña: manda un enlace para elegir una nueva. Por seguridad no dice si el email tiene cuenta. */
export async function pedirRecuperacion(email: string, volverA: string | undefined): Promise<void> {
  const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: volverA });
  if (error) throw error;
}

/** Contraseña nueva para la cuenta de la sesión actual (la que abrió el enlace de recuperación). */
export async function cambiarClave(clave: string): Promise<void> {
  const { error } = await supabase.auth.updateUser({ password: clave });
  if (error) throw error;
}

/** Entrar con una cuenta existente: llega un enlace al email. No crea cuentas nuevas. */
export async function entrarConEmail(email: string, volverA: string | undefined): Promise<void> {
  const { error } = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: volverA, shouldCreateUser: false } });
  if (error) throw error;
}

export async function cerrarSesion(): Promise<void> {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

// ---------------------------------------------------------------- repartidores (081–145)
export type EstadoRepartidor = 'pendiente' | 'aprobado' | 'rechazado' | 'suspendido';
export type Vehiculo = 'bicicleta' | 'moto' | 'auto' | 'a_pie';
export interface Repartidor {
  usuarioId: string;
  nombre: string;
  telefono: string;
  vehiculo: Vehiculo;
  estado: EstadoRepartidor;
  motivo: string | null;
  disponible: boolean;
  creadoEn: string;
}
interface FilaRepartidor {
  usuario_id: string; nombre: string; telefono: string; vehiculo: Vehiculo; estado: EstadoRepartidor;
  motivo: string | null; disponible: boolean; creado_en: string;
}
const mapRepartidor = (f: FilaRepartidor): Repartidor => ({
  usuarioId: f.usuario_id, nombre: f.nombre, telefono: f.telefono, vehiculo: f.vehiculo, estado: f.estado,
  motivo: f.motivo, disponible: f.disponible, creadoEn: f.creado_en,
});

export async function miRepartidor(userId: string): Promise<Repartidor | null> {
  const f = await ejecutar<FilaRepartidor | null>(
    supabase.from('repartidores').select('usuario_id, nombre, telefono, vehiculo, estado, motivo, disponible, creado_en').eq('usuario_id', userId).maybeSingle(),
  );
  return f ? mapRepartidor(f) : null;
}

export async function solicitarRepartidor(v: { nombre: string; telefono: string; vehiculo: Vehiculo }): Promise<Repartidor> {
  return mapRepartidor(await ejecutar<FilaRepartidor>(supabase.rpc('solicitar_repartidor', { p_nombre: v.nombre, p_telefono: v.telefono, p_vehiculo: v.vehiculo })));
}

export async function fijarDisponible(disponible: boolean): Promise<boolean> {
  return ejecutar<boolean>(supabase.rpc('fijar_disponible', { p_disponible: disponible }));
}

export interface OfertaEntrega {
  pedidoId: string; localNombre: string; retiro: string; barrioDestino: string; estado: string; envio: number; total: number; creadoEn: string;
}
export async function entregasDisponibles(): Promise<OfertaEntrega[]> {
  const filas = await ejecutar<{ pedido_id: string; local_nombre: string; retiro: string; barrio_destino: string; estado: string; envio_centavos: number; total_centavos: number; creado_en: string }[]>(
    supabase.rpc('entregas_disponibles'),
  );
  return filas.map((f) => ({ pedidoId: f.pedido_id, localNombre: f.local_nombre, retiro: f.retiro, barrioDestino: f.barrio_destino, estado: f.estado, envio: f.envio_centavos, total: f.total_centavos, creadoEn: f.creado_en }));
}

export interface EntregaRepartidor {
  id: string; estado: string; barrio: string; direccion: string | null; referencia: string | null; total: number; envio: number;
  pagoEstado: string; actualizadoEn: string;
  local: { nombre: string; retiro: string; lat: number | null; lng: number | null };
}
type FilaEntrega = {
  id: string; estado: string; barrio: string; direccion: string | null; direccion_referencia: string | null; total_centavos: number;
  envio_centavos: number; pago_estado: string; actualizado_en: string;
  locales: { nombre: string; punto_retiro: string | null; referencia: string | null; lat: number | null; lng: number | null } | { nombre: string; punto_retiro: string | null; referencia: string | null; lat: number | null; lng: number | null }[] | null;
};
const mapEntrega = (f: FilaEntrega): EntregaRepartidor => {
  const l = Array.isArray(f.locales) ? f.locales[0] : f.locales;
  return {
    id: f.id, estado: f.estado, barrio: f.barrio, direccion: f.direccion, referencia: f.direccion_referencia, total: f.total_centavos,
    envio: f.envio_centavos, pagoEstado: f.pago_estado, actualizadoEn: f.actualizado_en,
    local: { nombre: l?.nombre ?? '', retiro: l?.punto_retiro || l?.referencia || '', lat: l?.lat ?? null, lng: l?.lng ?? null },
  };
};
const COLUMNAS_ENTREGA = 'id, estado, barrio, direccion, direccion_referencia, total_centavos, envio_centavos, pago_estado, actualizado_en, locales(nombre, punto_retiro, referencia, lat, lng)';

export async function misEntregas(userId: string): Promise<EntregaRepartidor[]> {
  const filas = await ejecutar<FilaEntrega[]>(
    supabase.from('pedidos').select(COLUMNAS_ENTREGA).eq('repartidor_id', userId).order('actualizado_en', { ascending: false }).limit(20),
  );
  return filas.map(mapEntrega);
}

export async function tomarEntrega(id: string): Promise<void> {
  await ejecutar(supabase.rpc('tomar_entrega', { p_pedido_id: id }));
}
export async function liberarEntrega(id: string): Promise<void> {
  await ejecutar(supabase.rpc('liberar_entrega', { p_pedido_id: id }));
}
export async function avanzarEntrega(id: string, desde: string): Promise<void> {
  await ejecutar(supabase.rpc('avanzar_entrega', { p_pedido_id: id, p_desde: desde }));
}
export interface ResultadoCodigo {
  ok: boolean;
  bloqueado: boolean;
  restantes: number | null;
}
/** El repartidor confirma la entrega con el código de 4 dígitos que tiene el cliente. */
export async function entregarConCodigo(id: string, codigo: string): Promise<ResultadoCodigo> {
  const r = await ejecutar<{ ok: boolean; bloqueado?: boolean; restantes?: number }>(supabase.rpc('entregar_con_codigo', { p_pedido: id, p_codigo: codigo }));
  return { ok: !!r.ok, bloqueado: !!r.bloqueado, restantes: r.restantes ?? null };
}
/** Código de entrega del pedido: solo lo devuelve el servidor al cliente dueño, mientras el envío está en marcha. */
export async function miCodigoEntrega(id: string): Promise<string | null> {
  return (await ejecutar<string | null>(supabase.rpc('mi_codigo_entrega', { p_pedido: id }))) ?? null;
}
export async function opsForzarEntrega(pedido: string, motivo: string): Promise<void> {
  await ejecutar(supabase.rpc('ops_forzar_entrega', { p_pedido: pedido, p_motivo: motivo }));
}

export async function listarRepartidores(estado: EstadoRepartidor | null): Promise<Repartidor[]> {
  return (await ejecutar<FilaRepartidor[]>(supabase.rpc('listar_repartidores', { p_estado: estado }))).map(mapRepartidor);
}
export async function resolverRepartidor(usuario: string, estado: 'aprobado' | 'rechazado' | 'suspendido', motivo?: string): Promise<void> {
  await ejecutar(supabase.rpc('resolver_repartidor', { p_usuario: usuario, p_estado: estado, p_motivo: motivo ?? null }));
}

// ---------------------------------------------------------------- panel de administración (solo lectura)
export interface ResumenAdmin {
  pedidos_hoy: number;
  ventas_hoy_centavos: number;
  pedidos_activos: number;
  pedidos_sin_repartidor: number;
  reclamos_abiertos: number;
  altas_pendientes: number;
  repartidores_pendientes: number;
  repartidores_disponibles: number;
  locales: number;
  locales_prueba: number;
}

export async function resumenAdmin(): Promise<ResumenAdmin> {
  return ejecutar<ResumenAdmin>(supabase.rpc('admin_resumen'));
}

export type GrupoPedidos = 'activos' | 'hoy' | 'todos';
export interface PedidoAdmin {
  id: string;
  localNombre: string;
  estado: string;
  entrega: string;
  barrio: string;
  total: number;
  repartidorAsignado: boolean;
  creadoEn: string;
  actualizadoEn: string;
}
export async function pedidosAdmin(grupo: GrupoPedidos): Promise<PedidoAdmin[]> {
  const filas = await ejecutar<{ id: string; local_nombre: string; estado: string; entrega: string; barrio: string; total_centavos: number; repartidor_asignado: boolean; creado_en: string; actualizado_en: string }[]>(
    supabase.rpc('admin_pedidos', { p_grupo: grupo, p_limite: 50 }),
  );
  return filas.map((f) => ({
    id: f.id, localNombre: f.local_nombre, estado: f.estado, entrega: f.entrega, barrio: f.barrio, total: f.total_centavos,
    repartidorAsignado: f.repartidor_asignado, creadoEn: f.creado_en, actualizadoEn: f.actualizado_en,
  }));
}

export interface ReclamoAdmin { id: string; pedidoId: string; localNombre: string; motivo: string; estado: string; creadoEn: string }
export async function reclamosAdmin(): Promise<ReclamoAdmin[]> {
  const filas = await ejecutar<{ id: string; pedido_id: string; local_nombre: string; motivo: string; estado: string; creado_en: string }[]>(
    supabase.rpc('admin_reclamos', { p_limite: 50 }),
  );
  return filas.map((f) => ({ id: f.id, pedidoId: f.pedido_id, localNombre: f.local_nombre, motivo: f.motivo, estado: f.estado, creadoEn: f.creado_en }));
}

export interface AuditoriaAdmin { id: number; autorRol: string; accion: string; detalle: Record<string, unknown>; creadoEn: string }
export async function auditoriaAdmin(): Promise<AuditoriaAdmin[]> {
  const filas = await ejecutar<{ id: number; autor_rol: string; accion: string; detalle: Record<string, unknown>; creado_en: string }[]>(
    supabase.rpc('admin_auditoria', { p_limite: 50 }),
  );
  return filas.map((f) => ({ id: f.id, autorRol: f.autor_rol, accion: f.accion, detalle: f.detalle ?? {}, creadoEn: f.creado_en }));
}

// ---------------------------------------------------------------- edición completa de negocios (solo Atención)
export type DatosLocal = Partial<{
  nombre: string; rubro: string; barrio: string; referencia: string; punto_retiro: string;
  envio_centavos: number; demora_min_min: number; demora_max_min: number; barrios_envio: string[];
  horario: Franja[]; contactos: Contacto[]; logo_url: string | null;
}>;
export async function adminGuardarLocal(local: string, datos: DatosLocal): Promise<void> {
  await ejecutar(supabase.rpc('admin_guardar_local', { p_local: local, p_datos: datos }));
}

export function puedeAutorizarEnvioPropio(): Promise<boolean> {
  return ejecutar<boolean>(supabase.rpc('puede_autorizar_envio_propio'));
}

export async function autorizarEnvioPropio(local: string, activo: boolean): Promise<void> {
  await ejecutar(supabase.rpc('autorizar_envio_propio', { p_local: local, p_activo: activo }));
}

export type DatosProducto = Partial<{
  nombre: string; descripcion: string; precio_centavos: number; disponible: boolean; vegetariano: boolean;
  porciones: number; categoria: string | null; imagen_url: string | null;
}>;
export async function adminGuardarProducto(local: string, item: string | null, datos: DatosProducto): Promise<void> {
  await ejecutar(supabase.rpc('admin_guardar_producto', { p_local: local, p_item: item, p_datos: datos }));
}
export async function adminEliminarProducto(local: string, item: string): Promise<'eliminado' | 'ocultado'> {
  return ejecutar<'eliminado' | 'ocultado'>(supabase.rpc('admin_eliminar_producto', { p_local: local, p_item: item }));
}

export type DatosServicio = Partial<{ nombre: string; descripcion: string; duracion_min: number; precio_centavos: number | null; activo: boolean }>;
export async function adminGuardarServicio(local: string, servicio: string | null, datos: DatosServicio): Promise<void> {
  await ejecutar(supabase.rpc('admin_guardar_servicio', { p_local: local, p_servicio: servicio, p_datos: datos }));
}
export async function adminEliminarServicio(local: string, servicio: string): Promise<'eliminado' | 'desactivado'> {
  return ejecutar<'eliminado' | 'desactivado'>(supabase.rpc('admin_eliminar_servicio', { p_local: local, p_servicio: servicio }));
}

// ---------------------------------------------------------------- lista y detalle de comercios para el panel
export interface LocalLista { id: string; nombre: string; rubro: string; barrio: string; ficticio: boolean; productos: number; servicios: number; sinCargarEnvio: boolean }
export async function adminListarLocales(texto: string, pagina: number): Promise<LocalLista[]> {
  const filas = await ejecutar<{ id: string; nombre: string; rubro: string; barrio: string; ficticio: boolean; productos: number; servicios: number; sin_cargar: boolean }[]>(
    supabase.rpc('admin_locales_lista', { p_texto: texto, p_pagina: pagina, p_tamano: 20 }),
  );
  return filas.map((f) => ({ id: f.id, nombre: f.nombre, rubro: f.rubro, barrio: f.barrio, ficticio: f.ficticio, productos: Number(f.productos), servicios: Number(f.servicios), sinCargarEnvio: f.sin_cargar }));
}

/** Un comercio completo (con su carta y servicios), por id. */
export async function obtenerLocal(id: string): Promise<Local | null> {
  const fila = await ejecutar<FilaLocal | null>(supabase.from('locales').select(COLUMNAS_LOCAL_COMPLETO).eq('id', id).maybeSingle());
  return fila ? mapLocal(fila) : null;
}

export interface SemanaAdmin {
  dias: { dia: string; pedidos: number; ventas_centavos: number }[];
  top: { local: string; pedidos: number; ventas_centavos: number }[];
}
export async function semanaAdmin(): Promise<SemanaAdmin> {
  return ejecutar<SemanaAdmin>(supabase.rpc('admin_semana'));
}

// ---------------------------------------------------------------- portal de Comercio (solo lectura, por local)
export async function comercioResumen(local: string): Promise<ResumenComercio> {
  return ejecutar<ResumenComercio>(supabase.rpc('comercio_resumen', { p_local: local }));
}
export async function comercioPedidos(f: { local: string; desde: string; hasta: string; grupo: GrupoPedidosLocal; busqueda: string; pagina: number }): Promise<PaginaPedidosLocal> {
  return ejecutar<PaginaPedidosLocal>(
    supabase.rpc('comercio_pedidos', { p_local: f.local, p_desde: f.desde, p_hasta: f.hasta, p_grupo: f.grupo, p_busqueda: f.busqueda || undefined, p_pagina: f.pagina, p_tamano: 25 }),
  );
}
export async function comercioReporte(local: string, desde: string, hasta: string): Promise<ReporteComercio> {
  return ejecutar<ReporteComercio>(supabase.rpc('comercio_reporte', { p_local: local, p_desde: desde, p_hasta: hasta }));
}

// ---------------------------------------------------------------- calificaciones
export async function calificarPedido(v: { pedido: string; comercio: number; repartidor: number | null; comentario: string }): Promise<void> {
  await ejecutar(supabase.rpc('calificar_pedido', { p_pedido: v.pedido, p_comercio: v.comercio, p_repartidor: v.repartidor ?? undefined, p_comentario: v.comentario.trim() || undefined }));
}
export async function misCalificaciones(): Promise<CalificacionMia[]> {
  return (await ejecutar<CalificacionMia[]>(supabase.rpc('mis_calificaciones'))) ?? [];
}
export async function comercioCalificaciones(local: string, desde: string, hasta: string): Promise<ResumenCalificaciones> {
  return ejecutar<ResumenCalificaciones>(supabase.rpc('comercio_calificaciones', { p_local: local, p_desde: desde, p_hasta: hasta }));
}

// ---------------------------------------------------------------- direcciones guardadas
export async function misDirecciones(): Promise<DireccionGuardada[]> {
  return (
    await ejecutar<DireccionGuardada[]>(
      supabase.from('direcciones').select('id, etiqueta, barrio, direccion, referencia, predeterminada').order('predeterminada', { ascending: false }).order('creada_en', { ascending: false }),
    )
  ).map((d) => ({ ...d }));
}
export async function guardarDireccion(v: { id: string | null; borrador: BorradorDireccion; predeterminada: boolean }): Promise<void> {
  await ejecutar(
    supabase.rpc('guardar_direccion', { p_id: v.id as string, // null explícito: sin p_id el servidor no encuentra la función
      p_etiqueta: v.borrador.etiqueta, p_barrio: v.borrador.barrio, p_direccion: v.borrador.direccion, p_referencia: v.borrador.referencia || undefined, p_predeterminada: v.predeterminada }),
  );
}
export async function borrarDireccion(id: string): Promise<void> {
  await ejecutar(supabase.rpc('borrar_direccion', { p_id: id }));
}

// ---------------------------------------------------------------- cupones y notificaciones
export async function misCupones(): Promise<MisCupones> {
  return ejecutar<MisCupones>(supabase.rpc('mis_cupones'));
}
export async function misNotificaciones(): Promise<Notificacion[]> {
  return ejecutar<Notificacion[]>(supabase.from('notificaciones').select('id, tipo, titulo, texto, pedido_id, creada_en, leida_en').order('creada_en', { ascending: false }).limit(50));
}
export async function marcarNotificacionesLeidas(): Promise<void> {
  await ejecutar(supabase.rpc('marcar_notificaciones_leidas'));
}

// ---------------------------------------------------------------- portal de Comercio: horarios, pausa y finanzas
export async function comercioGuardarHorario(local: string, horario: FranjaEditable[]): Promise<void> {
  await ejecutar(supabase.rpc('comercio_guardar_horario', { p_local: local, p_horario: horario }));
}
export async function comercioPausar(local: string, modo: ModoPausa): Promise<string | null> {
  return (await ejecutar<string | null>(supabase.rpc('comercio_pausar', { p_local: local, p_modo: modo }))) ?? null;
}
export async function comercioFinanzas(local: string, desde: string, hasta: string): Promise<FinanzasComercio> {
  return ejecutar<FinanzasComercio>(supabase.rpc('comercio_finanzas', { p_local: local, p_desde: desde, p_hasta: hasta }));
}

// ---------------------------------------------------------------- equipo del comercio
export async function comercioEquipo(local: string): Promise<EquipoLocal> {
  return ejecutar<EquipoLocal>(supabase.rpc('comercio_equipo', { p_local: local }));
}
/** Devuelve el código en claro: se muestra una sola vez, en el servidor solo queda su hash. */
export async function comercioInvitar(local: string): Promise<string> {
  return ejecutar<string>(supabase.rpc('comercio_invitar', { p_local: local }));
}
export async function comercioRevocarInvitacion(local: string, ref: string): Promise<void> {
  await ejecutar(supabase.rpc('comercio_revocar_invitacion', { p_local: local, p_ref: ref }));
}
export async function comercioCambiarRol(local: string, usuario: string, rol: 'encargado' | 'staff'): Promise<void> {
  await ejecutar(supabase.rpc('comercio_cambiar_rol', { p_local: local, p_usuario: usuario, p_rol: rol }));
}
export async function comercioQuitarMiembro(local: string, usuario: string): Promise<void> {
  await ejecutar(supabase.rpc('comercio_quitar_miembro', { p_local: local, p_usuario: usuario }));
}
export async function opsEquipoLocal(local: string): Promise<EquipoLocal> {
  return ejecutar<EquipoLocal>(supabase.rpc('ops_equipo_local', { p_local: local }));
}
export async function opsCrearInvitacionLocal(local: string, rol: 'encargado' | 'staff'): Promise<string> {
  return ejecutar<string>(supabase.rpc('ops_crear_invitacion_local', { p_local: local, p_rol: rol }));
}
export async function opsRevocarInvitacionLocal(local: string, ref: string): Promise<void> {
  await ejecutar(supabase.rpc('ops_revocar_invitacion_local', { p_local: local, p_ref: ref }));
}
