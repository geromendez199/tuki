import type { MetadataRoute } from 'next';

const SITIO = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://tuki-app.com.ar';

// /reservar es el buscador público de locales y se indexa; sus subrutas (/reservar/turno, /reservar/<id>) son el flujo de reserva
// de una persona y no. Lo mismo con las páginas que muestran datos personales (reserva por código, turno compartido, cuenta).
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: ['/panel', '/admin', '/api/', '/reservar/', '/reserva/', '/t/', '/mis-turnos', '/mi-perfil', '/ciudad/elegir'] }],
    sitemap: `${SITIO}/sitemap.xml`,
  };
}
