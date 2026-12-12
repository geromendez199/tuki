import { SITIO } from '@/lib/datos-estructurados';

// Resumen para asistentes de IA (https://llmstxt.org). Solo hechos del producto: sin precios, reseñas ni cifras.
export const dynamic = 'force-static';

export function GET() {
  const texto = `# Tuki

> Tuki es una app web para reservar turnos en canchas de fútbol 5, fútbol 7, pádel y tenis en Argentina. Los locales cargan sus canchas, precios y horarios; las personas ven los horarios libres y reservan online.

- Alcance: solo Argentina. Las ciudades disponibles son las que tienen locales publicados.
- Precios: los fija cada local y se muestran en pesos argentinos en la ficha de cada local, al momento de elegir el horario.
- Seña y cancelación: cada local decide si pide seña y hasta cuántas horas antes se puede cancelar o reprogramar. El comprobante de la reserva muestra el código y la seña, si corresponde.
- Para reservar se confirma con un número de WhatsApp.

## Páginas

- [Buscar canchas con turnos libres](${SITIO}/reservar): por deporte, día y franja horaria.
- [Torneos](${SITIO}/torneos): torneos publicados por los locales.
- [Buscar equipo o rival](${SITIO}/buscar-equipo): publicaciones de jugadores.
- [Registrar un local](${SITIO}/registrar-local): alta de canchas para dueños y encargados.
- [Mapa del sitio](${SITIO}/sitemap.xml): incluye la ficha de cada local publicado (/v/<local>).

## Legales

- [Términos de uso](${SITIO}/terminos)
- [Política de privacidad](${SITIO}/privacidad)
`;
  return new Response(texto, { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } });
}
