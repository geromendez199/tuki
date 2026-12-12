import type { MetadataRoute } from 'next';
import { supabase } from '@tuki/core/src/backend/cliente';

const SITIO = (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://tuki-app.com.ar').replace(/\/$/, '');

// Se regenera como mucho cada hora. Locales activos y torneos publicados salen de la base (lectura anónima, como las páginas).
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const fijas: MetadataRoute.Sitemap = ['/', '/reservar', '/torneos', '/buscar-equipo', '/terminos', '/privacidad'].map((ruta) => ({
    url: SITIO + ruta,
    changeFrequency: ruta === '/' ? 'weekly' : 'daily',
  }));

  const [locales, torneos] = await Promise.all([
    supabase.from('venues').select('slug').eq('estado', 'activo').order('slug'),
    supabase.from('torneos').select('id, actualizado_en').in('estado', ['publicado', 'inscripciones_abiertas', 'en_curso']).order('inicio'),
  ]);

  return [
    ...fijas,
    ...(locales.data ?? []).map((l) => ({ url: `${SITIO}/v/${l.slug}`, changeFrequency: 'daily' as const })),
    ...(torneos.data ?? []).map((t) => ({ url: `${SITIO}/torneos/${t.id}`, lastModified: t.actualizado_en, changeFrequency: 'daily' as const })),
  ];
}
