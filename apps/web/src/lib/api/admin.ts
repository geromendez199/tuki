// Capa de servicios del panel de administración (/admin). Solo en el navegador, con la sesión de la persona.
// Cada RPC valida privado.es_super_admin() en la base y registra auditoría. Esta capa solo traduce errores.
// Las lecturas directas (planes, comisiones, categorías, fotos, auditoría) pasan por RLS: solo admin_general las ve completas.
import { supabase } from '@tuki/core/src/backend/cliente';
import type { Database } from '@tuki/core/src/backend/database.types';
import { ErrorPanel, type CodigoErrorPanel } from '@/types/panel';

type ErrorBase = { message: string; code?: string };

const MENSAJES: Record<string, { texto: string; codigo: CodigoErrorPanel }> = {
  permiso_denegado: { texto: 'Esta cuenta no tiene acceso a la administración.', codigo: 'permiso' },
  sin_permiso: { texto: 'Esta cuenta no tiene acceso a la administración.', codigo: 'permiso' },
  porcentaje_invalido: { texto: 'La comisión va de 0 a 100%.', codigo: 'validacion' },
  plan_no_disponible: { texto: 'Ese plan ya no existe.', codigo: 'no_encontrado' },
  estado_invalido_reporte: { texto: 'Ese estado de reporte no es válido.', codigo: 'validacion' },
  estado_invalido: { texto: 'Ese estado no es válido.', codigo: 'validacion' },
  local_inexistente: { texto: 'Ese local ya no existe.', codigo: 'no_encontrado' },
  estado_no_editable: { texto: 'Un local archivado no se modifica desde acá.', codigo: 'validacion' },
  motivo_requerido: { texto: 'Escribí el motivo (mínimo 5 caracteres).', codigo: 'validacion' },
  sin_canchas: { texto: 'Para activar el local hace falta al menos una cancha activa.', codigo: 'validacion' },
  sin_horarios: { texto: 'Para activar el local hay que cargar los horarios.', codigo: 'validacion' },
  nombre_invalido: { texto: 'El nombre tiene que tener entre 2 y 80 caracteres.', codigo: 'validacion' },
  slug_invalido: { texto: 'El slug solo puede tener minúsculas, números y guiones.', codigo: 'validacion' },
  slug_en_uso: { texto: 'Ese slug ya lo usa otro registro.', codigo: 'conflicto' },
  sena_invalida: { texto: 'La seña tiene que estar entre 0 y 100%.', codigo: 'validacion' },
  ciudad_no_disponible: { texto: 'La ciudad elegida no está activa.', codigo: 'validacion' },
  ciudad_inexistente: { texto: 'Esa ciudad ya no existe.', codigo: 'no_encontrado' },
  pais_invalido: { texto: 'El país tiene que ser Argentina (AR) o España (ES).', codigo: 'validacion' },
  moneda_invalida: { texto: 'La moneda no corresponde al país: ARS para Argentina, EUR para España.', codigo: 'validacion' },
  zona_horaria_invalida: { texto: 'La zona horaria no existe. Usá un nombre IANA, por ejemplo America/Argentina/Buenos_Aires.', codigo: 'validacion' },
  provincia_invalida: { texto: 'La provincia tiene que tener entre 2 y 80 caracteres.', codigo: 'validacion' },
  activa_invalida: { texto: 'Indicá si la ciudad está activa.', codigo: 'validacion' },
  email_invalido: { texto: 'Escribí un email completo.', codigo: 'validacion' },
  persona_sin_cuenta: { texto: 'Esa persona todavía no tiene cuenta.', codigo: 'no_encontrado' },
  no_autenticado: { texto: 'Tu sesión venció. Ingresá de nuevo.', codigo: 'permiso' },
};

/** Convierte el error de una RPC en un ErrorPanel con texto para la persona. Nunca muestra el código crudo. */
function convertir(error: ErrorBase): ErrorPanel {
  const conocido = MENSAJES[error.message.trim()];
  if (conocido) return new ErrorPanel(conocido.texto, conocido.codigo);
  return new ErrorPanel('No pudimos completar la acción. Probá de nuevo.', 'servidor');
}

/** Mensaje para mostrar en pantalla, incluidos los fallos de red que no pasan por la base. */
export function mensajeAdmin(e: unknown): string {
  if (e instanceof ErrorPanel) return e.message;
  return 'Sin conexión o el servidor no respondió. Probá de nuevo.';
}

type Rpc<F extends keyof Database['public']['Functions']> = Database['public']['Functions'][F]['Returns'];
type FilaLocal = Rpc<'admin_listar_locales'>[number];
type FilaCiudad = Rpc<'admin_listar_ciudades'>[number];
type FilaPersona = Rpc<'admin_listar_personas'>[number];
type FilaPersonaEmail = Rpc<'admin_buscar_persona_por_email'>[number];
type FilaLocalDePersona = Rpc<'admin_locales_de_persona'>[number];
export type { FilaLocal, FilaCiudad, FilaPersona, FilaPersonaEmail, FilaLocalDePersona };

export type ResumenCiudad = {
  id: string;
  nombre: string;
  pais: string;
  zona_horaria: string;
  locales: number;
  locales_activos: number;
  canchas_activas: number;
  reservas_hoy: number;
  reservas_mes: number;
};
export type Resumen = {
  locales: Record<string, number>;
  canchas_activas: number;
  reservas_hoy: number;
  reservas_mes: number;
  ciudades: ResumenCiudad[];
};

export type AjustesModeracion = { moderar_fotos: boolean; moderar_logos: boolean; moderar_torneos: boolean };
export type EstadoLocalAdmin = 'pendiente' | 'activo' | 'suspendido';

/** ¿Es admin_general la sesión actual? Sin sesión la RPC responde permiso denegado (42501): devolvemos false. */
export async function soyAdmin(): Promise<boolean> {
  // Sin sesión no hay nada que preguntar: evita un 401 en la consola del navegador. El permiso real lo sigue decidiendo la RPC.
  const { data: sesion } = await supabase.auth.getSession();
  if (!sesion.session) return false;
  const { data, error } = await supabase.rpc('admin_soy_admin_general');
  if (error) {
    if (error.code === '42501') return false;
    throw convertir(error);
  }
  return data === true;
}

export async function resumen(): Promise<Resumen> {
  const { data, error } = await supabase.rpc('admin_resumen_plataforma');
  if (error) throw convertir(error);
  return data as unknown as Resumen;
}

export async function listarLocales(f: { busqueda: string; estado: string | null; ciudadId: string | null }): Promise<FilaLocal[]> {
  const { data, error } = await supabase.rpc('admin_listar_locales', {
    p_busqueda: f.busqueda || undefined,
    p_estado: f.estado ?? undefined,
    p_ciudad_id: f.ciudadId ?? undefined,
  });
  if (error) throw convertir(error);
  return data;
}

export async function cambiarEstadoLocal(venueId: string, estado: EstadoLocalAdmin, motivo?: string): Promise<void> {
  const { error } = await supabase.rpc('admin_cambiar_estado_local', { p_venue_id: venueId, p_estado: estado, p_motivo: motivo });
  if (error) throw convertir(error);
}

export async function editarLocal(
  venueId: string,
  d: { nombre: string; slug: string; ciudadId: string; senaPorcentaje: number },
): Promise<void> {
  const { error } = await supabase.rpc('admin_editar_local', {
    p_venue_id: venueId,
    p_nombre: d.nombre,
    p_slug: d.slug,
    p_ciudad_id: d.ciudadId,
    p_sena_porcentaje: d.senaPorcentaje,
  });
  if (error) throw convertir(error);
}

export async function reasignarTitular(venueId: string, userId: string): Promise<void> {
  const { error } = await supabase.rpc('admin_reasignar_titular', { p_venue_id: venueId, p_user_id: userId });
  if (error) throw convertir(error);
}

export async function listarCiudades(): Promise<FilaCiudad[]> {
  const { data, error } = await supabase.rpc('admin_listar_ciudades');
  if (error) throw convertir(error);
  return data;
}

export async function guardarCiudad(c: {
  id: string | null;
  slug: string;
  nombre: string;
  provincia: string;
  pais: string;
  moneda: string;
  zonaHoraria: string;
  activa: boolean;
}): Promise<void> {
  const { error } = await supabase.rpc('admin_guardar_ciudad', {
    // null da de alta. Debe enviarse explícito: si falta la clave, PostgREST no encuentra la función.
    // El tipo generado marca uuid como obligatorio, por eso el cast.
    p_id: c.id as unknown as string,
    p_slug: c.slug,
    p_nombre: c.nombre,
    p_provincia: c.provincia,
    p_pais: c.pais,
    p_moneda: c.moneda,
    p_zona_horaria: c.zonaHoraria,
    p_activa: c.activa,
  });
  if (error) throw convertir(error);
}

export async function buscarPersonas(busqueda: string): Promise<FilaPersona[]> {
  const { data, error } = await supabase.rpc('admin_listar_personas', { p_busqueda: busqueda || undefined, p_limite: 30 });
  if (error) throw convertir(error);
  return data;
}

export async function buscarPersonaPorEmail(email: string): Promise<FilaPersonaEmail[]> {
  const { data, error } = await supabase.rpc('admin_buscar_persona_por_email', { p_email: email });
  if (error) throw convertir(error);
  return data;
}

export async function localesDePersona(userId: string): Promise<FilaLocalDePersona[]> {
  const { data, error } = await supabase.rpc('admin_locales_de_persona', { p_user_id: userId });
  if (error) throw convertir(error);
  return data;
}

export async function ajustesModeracion(): Promise<AjustesModeracion> {
  const { data, error } = await supabase
    .from('plataforma_ajustes')
    .select('moderar_fotos, moderar_logos, moderar_torneos')
    .eq('id', 1)
    .single();
  if (error) throw convertir(error);
  return data;
}

export async function guardarAjustesModeracion(a: AjustesModeracion): Promise<void> {
  const { error } = await supabase.rpc('configurar_moderacion', { p_fotos: a.moderar_fotos, p_logos: a.moderar_logos, p_torneos: a.moderar_torneos });
  if (error) throw convertir(error);
}

export async function fotosPendientes() {
  const { data, error } = await supabase
    .from('venue_fotos')
    .select('id, orden, creado_en, venues(nombre)')
    .eq('estado', 'pendiente')
    .order('creado_en', { ascending: true })
    .limit(50);
  if (error) throw convertir(error);
  return data;
}

export async function moderarFoto(fotoId: string, estado: 'aprobada' | 'oculta'): Promise<void> {
  const { error } = await supabase.rpc('moderar_foto', { p_foto_id: fotoId, p_estado: estado });
  if (error) throw convertir(error);
}

export async function logosPendientes() {
  const { data, error } = await supabase
    .from('venues')
    .select('id, nombre, slug, logo_path')
    .eq('logo_estado', 'pendiente')
    .order('creado_en', { ascending: true })
    .limit(50);
  if (error) throw convertir(error);
  return data;
}

export async function moderarLogo(venueId: string, estado: 'aprobado' | 'oculto'): Promise<void> {
  const { error } = await supabase.rpc('moderar_logo', { p_venue_id: venueId, p_estado: estado });
  if (error) throw convertir(error);
}

export async function planes() {
  const { data, error } = await supabase
    .from('plans')
    .select('id, codigo, nombre, precio_mensual_centavos, max_recursos, activo')
    .order('precio_mensual_centavos', { ascending: true });
  if (error) throw convertir(error);
  return data;
}

export async function comisionesVigentes() {
  const { data, error } = await supabase
    .from('commission_rules')
    .select('plan_id, porcentaje, vigente_desde')
    .order('vigente_desde', { ascending: false });
  if (error) throw convertir(error);
  return data;
}

export async function guardarPlan(p: {
  codigo: string;
  nombre: string;
  precioCentavos: number;
  maxRecursos: number;
  activo: boolean;
}): Promise<void> {
  const { error } = await supabase.rpc('guardar_plan', {
    p_codigo: p.codigo,
    p_nombre: p.nombre,
    p_precio_mensual_centavos: p.precioCentavos,
    p_max_recursos: p.maxRecursos,
    p_activo: p.activo,
  });
  if (error) throw convertir(error);
}

export async function guardarComision(planCodigo: string, porcentaje: number): Promise<void> {
  const { error } = await supabase.rpc('guardar_comision', { p_plan_codigo: planCodigo, p_porcentaje: porcentaje });
  if (error) throw convertir(error);
}

export async function listarReportes(estado: string) {
  const { data, error } = await supabase.rpc('listar_reportes', { p_estado: estado });
  if (error) throw convertir(error);
  return data;
}

export async function resolverReporte(reporteId: string, estado: 'resuelto' | 'descartado'): Promise<void> {
  const { error } = await supabase.rpc('resolver_reporte', { p_reporte_id: reporteId, p_estado: estado });
  if (error) throw convertir(error);
}

/** Reportes de reseñas con el contenido a la vista. Solo admin general. */
export async function listarResenasReportadas(estado: 'abierto' | 'resuelto' | 'descartado') {
  const { data, error } = await supabase.rpc('listar_resenas_reportadas', { p_estado: estado });
  if (error) throw convertir(error);
  return data;
}

/** Oculta o restaura una reseña. Ocultar resuelve sus reportes abiertos; no borra nada. */
export async function moderarResenaAdmin(resenaId: string, oculta: boolean): Promise<void> {
  const { error } = await supabase.rpc('moderar_resena', { p_resena_id: resenaId, p_oculta: oculta });
  if (error) throw convertir(error);
}

export async function categorias() {
  const { data, error } = await supabase.from('categories').select('id, slug, nombre, descripcion, icono, orden, activa').order('orden', { ascending: true });
  if (error) throw convertir(error);
  return data;
}

export async function guardarCategoria(c: {
  id: string;
  slug: string;
  nombre: string;
  descripcion: string;
  icono: string;
  orden: number;
  activa: boolean;
}): Promise<void> {
  const { error } = await supabase.rpc('guardar_categoria', {
    p_id: c.id,
    p_slug: c.slug,
    p_nombre: c.nombre,
    p_descripcion: c.descripcion,
    p_icono: c.icono,
    p_orden: c.orden,
    p_activa: c.activa,
  });
  if (error) throw convertir(error);
}

export async function auditoria(accion: string) {
  let consulta = supabase
    .from('audit_log')
    .select('id, accion, tabla, registro_id, venue_id, detalle, creado_en')
    .order('creado_en', { ascending: false })
    .limit(100);
  if (accion) consulta = consulta.eq('accion', accion);
  const { data, error } = await consulta;
  if (error) throw convertir(error);
  return data;
}
