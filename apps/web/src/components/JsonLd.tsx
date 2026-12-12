import { serializarJsonLd } from '@/lib/datos-estructurados';

/** Bloque JSON-LD para buscadores. Se renderiza en el servidor; no agrega JavaScript al cliente. */
export function JsonLd({ datos }: { datos: unknown }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializarJsonLd(datos) }} />;
}
