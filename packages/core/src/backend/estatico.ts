// Rutas estáticas de la web de vecinos. Se ejecutan en Node durante el build (expo export), nunca en el navegador.
// Usa solo la clave publicable: lo que puede leerse lo decide la RLS (el catálogo es público).
import { SUPABASE_CLAVE_PUBLICABLE, SUPABASE_URL } from './config';

// Ids de locales para pre-renderizar sus fichas. Si la consulta falla, devuelve [] y las fichas
// se resuelven en el navegador a través de la regla de reescritura de Vercel.
export async function idsLocalesParaBuild(): Promise<Record<string, string>[]> {
  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/locales?select=id`, {
      headers: { apikey: SUPABASE_CLAVE_PUBLICABLE, Authorization: `Bearer ${SUPABASE_CLAVE_PUBLICABLE}` },
    });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const filas = (await r.json()) as { id: string }[];
    return filas.map((f) => ({ id: f.id }));
  } catch (e) {
    console.warn('No se pudieron leer los locales para pre-renderizar:', (e as Error).message);
    return [];
  }
}
