import type { LocalPublico } from './publico';
import { WHATSAPP_TUKI } from './contacto';

// Datos estructurados (schema.org en JSON-LD) para buscadores y asistentes de IA.
// Regla: solo hechos que salen de la base o del producto. Nada de precios inventados, reseñas,
// puntajes agregados ni horarios que el local no cargó.

export const SITIO = (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://tuki-app.com.ar').replace(/\/$/, '');

/** Serializa para un <script type="application/ld+json"> sin permitir cerrar la etiqueta desde un dato. */
export function serializarJsonLd(datos: unknown): string {
  return JSON.stringify(datos).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026');
}

export function jsonLdSitio() {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': `${SITIO}/#organizacion`,
        name: 'Tuki',
        url: SITIO,
        logo: `${SITIO}/icons/icon-512.png`,
        areaServed: { '@type': 'Country', name: 'Argentina' },
        contactPoint: { '@type': 'ContactPoint', contactType: 'customer support', telephone: WHATSAPP_TUKI, availableLanguage: 'es' },
      },
      {
        '@type': 'WebSite',
        '@id': `${SITIO}/#sitio`,
        name: 'Tuki',
        url: SITIO,
        inLanguage: 'es-AR',
        description: 'Turnos online para canchas de fútbol 5, pádel y tenis en Argentina.',
        publisher: { '@id': `${SITIO}/#organizacion` },
      },
    ],
  };
}

const DEPORTE_SCHEMA: Record<string, string> = {
  'futbol-5': 'Fútbol 5',
  'futbol-7': 'Fútbol 7',
  padel: 'Pádel',
  tenis: 'Tenis',
};

export function jsonLdLocal(local: LocalPublico, imagen?: string | null) {
  const url = `${SITIO}/v/${local.slug}`;
  const deportes = [...new Set(local.recursos.map((r) => r.categoria?.slug).filter((s): s is string => Boolean(s)))].map(
    (s) => DEPORTE_SCHEMA[s] ?? s,
  );
  return {
    '@context': 'https://schema.org',
    '@type': 'SportsActivityLocation',
    '@id': `${url}#local`,
    name: local.nombre,
    url,
    ...(local.descripcion ? { description: local.descripcion } : {}),
    ...(imagen ? { image: imagen } : {}),
    address: {
      '@type': 'PostalAddress',
      streetAddress: local.direccion,
      addressLocality: local.ciudad.nombre,
      addressRegion: local.ciudad.provincia,
      addressCountry: 'AR',
    },
    ...(local.latitud != null && local.longitud != null
      ? { geo: { '@type': 'GeoCoordinates', latitude: local.latitud, longitude: local.longitud } }
      : {}),
    ...(local.whatsapp ? { telephone: local.whatsapp } : {}),
    ...(deportes.length ? { sport: deportes } : {}),
    currenciesAccepted: local.ciudad.moneda,
    potentialAction: {
      '@type': 'ReserveAction',
      target: { '@type': 'EntryPoint', urlTemplate: url, inLanguage: 'es-AR' },
    },
  };
}
