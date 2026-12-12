import { notFound } from 'next/navigation';
import { cookies } from 'next/headers';
import { supabase } from '@tuki/core/src/backend/cliente';
import { CIUDAD_POR_DEFECTO, COOKIE_CIUDAD, type Ciudad, type Moneda, type Pais } from '@/lib/ciudad';

/**
 * Ciudades que se ofrecen en el selector: las activas que tienen al menos un local publicado, más la ciudad por defecto.
 * Las ciudades nacen cuando un local carga su dirección; una ciudad sin locales publicados no aparece para las personas.
 */
export async function listarCiudadesActivas(): Promise<Ciudad[]> {
  const [ciudades, locales] = await Promise.all([
    supabase.from('cities').select('id, slug, nombre, provincia, pais, moneda, zona_horaria').eq('activa', true).order('nombre'),
    supabase.from('venues').select('ciudad_id').eq('estado', 'activo'),
  ]);
  if (ciudades.error || !ciudades.data) return [];
  // Si no se pudo leer la lista de locales no se filtra: mejor mostrar de más que dejar la app sin ciudades.
  const conLocales = locales.error || !locales.data ? null : new Set(locales.data.map((v) => v.ciudad_id));
  return ciudades.data
    .filter((c) => conLocales === null || conLocales.has(c.id) || c.slug === CIUDAD_POR_DEFECTO)
    .map((c) => ({
      id: c.id,
      slug: c.slug,
      nombre: c.nombre,
      provincia: c.provincia,
      pais: c.pais as Pais,
      moneda: c.moneda as Moneda,
      zona: c.zona_horaria,
    }));
}

/** Ciudad de la cookie. Si la cookie no es válida, la ciudad por defecto. */
export async function ciudadActual(): Promise<Ciudad | null> {
  const almacen = await cookies();
  const slug = almacen.get(COOKIE_CIUDAD)?.value ?? CIUDAD_POR_DEFECTO;
  const ciudades = await listarCiudadesActivas();
  return ciudades.find((c) => c.slug === slug) ?? ciudades.find((c) => c.slug === CIUDAD_POR_DEFECTO) ?? null;
}

/** Sólo para la página de inicio: indica si la persona todavía no eligió ciudad. */
export async function tieneCiudadElegida(): Promise<boolean> {
  const almacen = await cookies();
  return almacen.has(COOKIE_CIUDAD);
}

/** Ciudad para las páginas de turnos. Nunca redirige: sin cookie usa la ciudad por defecto, y el selector del menú permite cambiarla. */
export async function ciudadOIr(): Promise<Ciudad> {
  const ciudad = await ciudadActual();
  if (!ciudad) notFound();
  return ciudad;
}
