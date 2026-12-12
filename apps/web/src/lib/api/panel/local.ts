// Capa de servicios del panel del local: ver ./base.ts para el contrato general (RLS, RPC security definer, solo navegador).
import { supabase } from '@tuki/core/src/backend/cliente';
import { PROVINCIAS_AR } from '@tuki/core/src/domain/direcciones';
import { AMENITIES } from '@/lib/publico';
import { CanchaEditable, CategoriaOpcion, EstadoLocal, FichaEditable, FotoLocal, TramoHorario, MiembroEquipo, ErrorPanel } from '@/types/panel';
import { aErrorPanel } from './base';

// ---- Ficha del local: datos, fotos, logo y canchas ----
// Las escrituras usan las RPC de la ficha del local (guardar_ficha_local, guardar_recurso,
// registrar_foto_local, registrar_logo_local, quitar_foto_local). Las fotos y el logo se suben a Storage
// en la carpeta del local; la RPC verifica que la ruta sea de ese local antes de registrarla.

export async function obtenerFichaEditable(venueId: string): Promise<{ ficha: FichaEditable; categorias: CategoriaOpcion[] }> {
  const [v, cats] = await Promise.all([
    supabase
      .from('venues')
      .select('id, nombre, direccion, barrio, referencia_acceso, whatsapp, pausado_whatsapp, latitud, longitud, descripcion, amenities, logo_path, logo_estado')
      .eq('id', venueId)
      .single(),
    supabase.from('categories').select('id, nombre').eq('activa', true).order('nombre'),
  ]);
  if (v.error) throw aErrorPanel(v.error);
  if (cats.error) throw aErrorPanel(cats.error);
  const d = v.data;
  const am = (d.amenities ?? {}) as Record<string, unknown>;
  return {
    ficha: {
      id: d.id,
      nombre: d.nombre,
      direccion: d.direccion ?? '',
      barrio: d.barrio ?? '',
      referencia: d.referencia_acceso ?? '',
      whatsapp: d.whatsapp ?? '',
      pausadoWhatsapp: Boolean(d.pausado_whatsapp),
      latitud: d.latitud === null ? '' : String(d.latitud),
      longitud: d.longitud === null ? '' : String(d.longitud),
      descripcion: d.descripcion ?? '',
      servicios: Object.fromEntries(Object.keys(AMENITIES).map((k) => [k, am[k] === true])),
      logoEstado: d.logo_estado,
      tieneLogo: d.logo_path !== null,
    },
    categorias: (cats.data ?? []).map((c) => ({ id: c.id, nombre: c.nombre })),
  };
}

export async function listarFotosLocal(venueId: string): Promise<FotoLocal[]> {
  const { data, error } = await supabase.from('venue_fotos').select('id, orden, estado').eq('venue_id', venueId).order('orden');
  if (error) throw aErrorPanel(error);
  return (data ?? []).map((f) => ({ id: f.id, orden: f.orden, estado: f.estado }));
}

export async function listarCanchasEditables(venueId: string): Promise<CanchaEditable[]> {
  const { data, error } = await supabase
    .from('resources')
    .select('id, nombre, category_id, precio_base_centavos, duracion_minutos, duraciones_permitidas, techada, superficie, activo')
    .eq('venue_id', venueId)
    .order('orden')
    .order('nombre');
  if (error) throw aErrorPanel(error);
  return (data ?? []).map((r) => ({
    id: r.id,
    nombre: r.nombre,
    categoriaId: r.category_id,
    precioCentavos: Number(r.precio_base_centavos),
    duracionMinutos: r.duracion_minutos,
    duracionesPermitidas: r.duraciones_permitidas ?? [r.duracion_minutos],
    techada: r.techada,
    superficie: r.superficie ?? '',
    activo: r.activo,
  }));
}

export type DatosFicha = Omit<FichaEditable, 'id' | 'logoEstado' | 'tieneLogo'>;

export async function guardarFichaEditable(venueId: string, d: DatosFicha): Promise<void> {
  const wa = d.whatsapp.replace(/[\s()-]/g, '');
  if (wa && !/^\+549\d{10,11}$/.test(wa)) {
    throw new ErrorPanel('El WhatsApp tiene que empezar con +549, con código de área y número. Ejemplo: +5493492123456.', 'validacion');
  }
  if (!d.direccion.trim()) throw new ErrorPanel('Escribí la dirección.', 'validacion');
  const lat = d.latitud.trim();
  const lng = d.longitud.trim();
  const amenities = Object.fromEntries(Object.keys(AMENITIES).map((k) => [k, d.servicios[k] === true]));
  const { error } = await supabase.rpc('guardar_ficha_local', {
    p_venue_id: venueId,
    p_barrio: d.barrio,
    p_direccion: d.direccion,
    p_referencia: d.referencia,
    p_whatsapp: wa,
    p_pausado_whatsapp: d.pausadoWhatsapp,
    // La función acepta null (sin dato). Los tipos generados no lo reflejan, por eso el cast.
    p_latitud: lat ? Number(lat) : (null as unknown as number),
    p_longitud: lng ? Number(lng) : (null as unknown as number),
    p_amenities: amenities,
    p_descripcion: d.descripcion,
  });
  if (error) throw aErrorPanel(error);
}

export type DatosCancha = Omit<CanchaEditable, 'id'>;

/**
 * Crea (id null) o edita una cancha. El precio llega en pesos o euros y se guarda en centavos.
 * Las duraciones que se venden van en `duracionesPermitidas`: la base de la cancha es la menor (la que usa el servidor como turno mínimo).
 */
export async function guardarCancha(venueId: string, id: string | null, d: DatosCancha): Promise<void> {
  const nombre = d.nombre.trim();
  if (nombre.length < 2) throw new ErrorPanel('Escribí el nombre de la cancha.', 'validacion');
  if (!Number.isInteger(d.precioCentavos) || d.precioCentavos < 0) {
    throw new ErrorPanel('El precio tiene que ser un número igual o mayor a cero.', 'validacion');
  }
  const duraciones = [...new Set(d.duracionesPermitidas)].sort((a, b) => a - b);
  if (duraciones.length < 1 || duraciones.length > 2) {
    throw new ErrorPanel('Elegí una duración, o dos como máximo.', 'validacion');
  }
  const { data, error } = await supabase.rpc('guardar_recurso', {
    p_venue_id: venueId,
    // null crea una cancha nueva; el tipo generado no lo admite, por eso el cast.
    p_id: id as unknown as string,
    p_category_id: d.categoriaId,
    p_nombre: nombre,
    p_precio_base_centavos: d.precioCentavos,
    p_duracion_minutos: duraciones[0] ?? d.duracionMinutos,
    p_techada: d.techada,
    p_superficie: d.superficie.trim() || undefined,
    p_activo: d.activo,
  });
  if (error) throw aErrorPanel(error);
  const canchaId = (data as unknown as { id: string }).id;
  const { error: errDuraciones } = await supabase.rpc('guardar_duraciones_cancha', {
    p_resource_id: canchaId,
    p_duraciones: duraciones as unknown as number[],
  });
  if (errDuraciones) throw aErrorPanel(errDuraciones);
}


// ---- Equipo del local (sólo titular) ----

export type FilaEquipo = { user_id: string; rol: string; nombre: string; apellido: string; dni: string; creado_en: string };

/** Lista de personas con acceso al local, con nombre y DNI/NIE. El servidor rechaza a quien no es titular. */
export async function listarEquipo(venueId: string): Promise<MiembroEquipo[]> {
  const { data, error } = await supabase.rpc('listar_equipo_local', { p_venue_id: venueId });
  if (error) throw aErrorPanel(error);
  return ((data ?? []) as unknown as FilaEquipo[]).map((f) => ({
    userId: f.user_id,
    rol: f.rol === 'owner' ? 'owner' : 'staff',
    nombre: f.nombre,
    apellido: f.apellido,
    dni: f.dni,
    creadoEn: f.creado_en,
  }));
}

/** Da acceso al local a una persona que ya tiene cuenta, identificada por su DNI o NIE. */
export async function agregarMiembro(venueId: string, dni: string, rol: 'owner' | 'staff'): Promise<void> {
  const { error } = await supabase.rpc('agregar_miembro_local', { p_venue_id: venueId, p_dni: dni.trim(), p_rol: rol });
  if (error) throw aErrorPanel(error);
}

export async function cambiarRolMiembro(venueId: string, userId: string, rol: 'owner' | 'staff'): Promise<void> {
  const { error } = await supabase.rpc('cambiar_rol_miembro', { p_venue_id: venueId, p_user_id: userId, p_rol: rol });
  if (error) throw aErrorPanel(error);
}

export async function quitarMiembro(venueId: string, userId: string): Promise<void> {
  const { error } = await supabase.rpc('quitar_miembro_local', { p_venue_id: venueId, p_user_id: userId });
  if (error) throw aErrorPanel(error);
}

export const LIMITES_IMAGEN = {
  foto: { bucket: 'locales-fotos', maximo: 5 * 1024 * 1024, tipos: ['image/jpeg', 'image/png', 'image/webp'], rpc: 'registrar_foto_local' },
  logo: { bucket: 'locales-logos', maximo: 1024 * 1024, tipos: ['image/png', 'image/webp'], rpc: 'registrar_logo_local' },
} as const;

/** Sube una foto o el logo a Storage y lo registra en el local (queda pendiente de revisión). */
export async function subirImagenLocal(venueId: string, tipo: keyof typeof LIMITES_IMAGEN, archivo: File): Promise<void> {
  const reglas = LIMITES_IMAGEN[tipo];
  if (!(reglas.tipos as readonly string[]).includes(archivo.type)) {
    throw new ErrorPanel(tipo === 'foto' ? 'La foto tiene que ser JPG, PNG o WebP.' : 'El logo tiene que ser PNG o WebP.', 'validacion');
  }
  if (archivo.size > reglas.maximo) {
    throw new ErrorPanel(tipo === 'foto' ? 'La foto pesa más de 5 MB.' : 'El logo pesa más de 1 MB.', 'validacion');
  }
  const extension = archivo.type === 'image/jpeg' ? 'jpg' : archivo.type === 'image/png' ? 'png' : 'webp';
  const ruta = `${venueId}/${crypto.randomUUID()}.${extension}`;
  const { error: errSubida } = await supabase.storage.from(reglas.bucket).upload(ruta, archivo, { contentType: archivo.type, upsert: false });
  if (errSubida) throw new ErrorPanel('No pudimos subir el archivo. Probá de nuevo.', 'servidor');
  const { error } = await supabase.rpc(reglas.rpc, { p_venue_id: venueId, p_path: ruta });
  if (error) throw aErrorPanel(error);
}

/** Quita la foto del local y borra su archivo de Storage. Si el borrado del archivo falla, la foto ya no se ve. */
export async function quitarFotoLocal(fotoId: string): Promise<void> {
  const { data: ruta, error } = await supabase.rpc('quitar_foto_local', { p_foto_id: fotoId });
  if (error) throw aErrorPanel(error);
  if (typeof ruta === 'string' && ruta) {
    const { error: errBorrado } = await supabase.storage.from('locales-fotos').remove([ruta]);
    if (errBorrado) console.warn('No se pudo borrar el archivo de la foto quitada:', errBorrado.message);
  }
}

/** Enlace público /t/[token] del turno. Lo crea el servidor; el personal del local también puede hacerlo. */
export async function crearEnlaceTurno(bookingId: string): Promise<string> {
  const { data, error } = await supabase.rpc('crear_enlace_turno', { p_booking_id: bookingId });
  if (error) throw aErrorPanel(error);
  const fila = Array.isArray(data) ? data[0] : data;
  if (!fila?.token) throw new ErrorPanel('No pudimos crear el enlace del turno.', 'servidor');
  return `${window.location.origin}/t/${fila.token}`;
}


// ---- Horarios y publicación del local ----
// Horarios: la RPC reemplaza la semana completa en una transacción. Los días sin tramos quedan cerrados.
// Publicar: la RPC exige al menos una cancha activa y un horario; el servidor decide, no la pantalla.

export async function obtenerHorarios(venueId: string): Promise<TramoHorario[]> {
  const { data, error } = await supabase
    .from('operating_hours')
    .select('dia_semana, abre_min, cierra_min')
    .eq('venue_id', venueId)
    .order('dia_semana')
    .order('abre_min');
  if (error) throw aErrorPanel(error);
  return (data ?? []).map((h) => ({ diaSemana: h.dia_semana, abreMin: h.abre_min, cierraMin: h.cierra_min }));
}

export async function guardarHorarios(venueId: string, tramos: TramoHorario[]): Promise<void> {
  const { error } = await supabase.rpc('guardar_horarios_local', {
    p_venue_id: venueId,
    p_horarios: tramos.map((t) => ({ dia_semana: t.diaSemana, abre_min: t.abreMin, cierra_min: t.cierraMin })),
  });
  if (error) throw aErrorPanel(error);
}

export async function obtenerEstadoLocal(venueId: string): Promise<EstadoLocal> {
  const { data, error } = await supabase.from('venues').select('estado').eq('id', venueId).single();
  if (error) throw aErrorPanel(error);
  return data.estado as EstadoLocal;
}

/** Publica (true) u oculta (false) el local. Solo alterna entre pendiente y activo. */
export async function cambiarPublicacionLocal(venueId: string, publicado: boolean): Promise<EstadoLocal> {
  const { data, error } = await supabase.rpc('cambiar_estado_local', { p_venue_id: venueId, p_activo: publicado });
  if (error) throw aErrorPanel(error);
  return (data as unknown as { estado: string }).estado as EstadoLocal;
}


// ---- Alta de local ----

export type DatosAltaLocal = {
  nombre: string;
  slug: string;
  /** Calle y número. */
  direccion: string;
  whatsapp: string;
  /** Ciudad y provincia salen de la dirección elegida; la ciudad se crea en la base si todavía no existe. */
  ciudad: string;
  provincia: string;
  latitud: number | null;
  longitud: number | null;
};

/** Crea el local en estado pendiente y deja a la persona como titular. Se publica después desde "Mi local". */
export async function crearLocal(d: DatosAltaLocal): Promise<{ id: string; nombre: string }> {
  const nombre = d.nombre.trim();
  const slug = d.slug.trim().toLowerCase();
  const direccion = d.direccion.trim();
  const wa = d.whatsapp.replace(/[\s()-]/g, '');
  if (nombre.length < 2 || nombre.length > 80) throw new ErrorPanel('El nombre tiene que tener entre 2 y 80 caracteres.', 'validacion');
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || slug.length < 3 || slug.length > 60) {
    throw new ErrorPanel('El identificador solo puede tener letras sin acento, números y guiones (entre 3 y 60 caracteres).', 'validacion');
  }
  if (direccion.length < 3 || direccion.length > 160) throw new ErrorPanel('Escribí la dirección (entre 3 y 160 caracteres).', 'validacion');
  if (wa && !/^\+549\d{10,11}$/.test(wa)) {
    throw new ErrorPanel('El WhatsApp tiene que empezar con +549, con código de área y número.', 'validacion');
  }
  const ciudad = d.ciudad.trim();
  if (ciudad.length < 2 || ciudad.length > 80) throw new ErrorPanel('Indicá la ciudad del local.', 'validacion');
  if (!PROVINCIAS_AR.some((p) => p === d.provincia)) throw new ErrorPanel('Elegí la provincia del local.', 'validacion');
  const { data, error } = await supabase.rpc('crear_local', {
    p_nombre: nombre,
    p_slug: slug,
    p_direccion: direccion,
    p_whatsapp: wa || undefined,
    p_ciudad: ciudad,
    p_provincia: d.provincia,
    p_latitud: d.latitud ?? undefined,
    p_longitud: d.longitud ?? undefined,
  });
  if (error) throw aErrorPanel(error);
  const fila = data as unknown as { id: string; nombre: string };
  return { id: fila.id, nombre: fila.nombre };
}
