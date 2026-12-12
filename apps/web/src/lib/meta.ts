import type { Metadata } from 'next';

// Título, descripción, URL canónica y Open Graph de una página, en un solo lugar.
// Next reemplaza el objeto openGraph del layout entero (incluida la imagen de app/opengraph-image.tsx),
// así que cada página arma el suyo con su og:url y vuelve a declarar la imagen.
const IMAGEN = { url: '/opengraph-image', width: 1200, height: 630, alt: 'Tuki · Reservá tu cancha en menos de un minuto' };

export function metaPagina({ titulo, descripcion, ruta, indexar = true }: { titulo: string; descripcion: string; ruta: string; indexar?: boolean }): Metadata {
  return {
    title: titulo,
    description: descripcion,
    ...(indexar ? { alternates: { canonical: ruta } } : { robots: { index: false, follow: true } }),
    openGraph: { type: 'website', locale: 'es_AR', siteName: 'Tuki', title: titulo, description: descripcion, url: ruta, images: [IMAGEN] },
    twitter: { card: 'summary_large_image', title: titulo, description: descripcion, images: [IMAGEN.url] },
  };
}
