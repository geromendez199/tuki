import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { supabase } from '@tuki/core/src/backend/cliente';
import { CIUDAD_POR_DEFECTO, COOKIE_CIUDAD, type Ciudad, type Moneda, type Pais } from '@/lib/ciudad';

/** Ciudades activas, leídas de la tabla cities (lectura pública). */
export async function listarCiudadesActivas(): Promise<Ciudad[]> {
  const { data, error } = await supabase
    .from('cities')
    .select('id, slug, nombre, provincia, pais, moneda, zona_horaria')
    .eq('activa', true)
    .order('nombre');
  if (error || !data) return [];
  return data.map((c) => ({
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

/** Para páginas de turnos: sin ciudad elegida, manda a elegir país y ciudad. */
export async function ciudadOIr(): Promise<Ciudad> {
  if (!(await tieneCiudadElegida())) redirect('/ciudad');
  const ciudad = await ciudadActual();
  if (!ciudad) redirect('/ciudad');
  return ciudad;
}
