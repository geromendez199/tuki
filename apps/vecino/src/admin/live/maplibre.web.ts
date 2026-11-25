// MapLibre GL cargado a pedido, con teselas de OpenStreetMap HOT (sin costo ni clave). Lo comparten los mapas de la administración.
export const ESTILO = {
  version: 8 as const,
  sources: {
    osm: { type: 'raster' as const, tiles: ['https://tile-a.openstreetmap.fr/hot/{z}/{x}/{y}.png'], tileSize: 256, maxzoom: 19, attribution: '© OpenStreetMap contributors · HOT' },
  },
  layers: [{ id: 'osm', type: 'raster' as const, source: 'osm' }],
};
/** Estilos de MapLibre: se piden solo en esta pantalla (un import estático los metería en todas las páginas). */
function cargarEstilos() {
  if (document.getElementById('maplibre-estilos')) return;
  const l = document.createElement('link');
  l.id = 'maplibre-estilos';
  l.rel = 'stylesheet';
  l.href = '/vendor/maplibre-gl.css';
  document.head.appendChild(l);
}

/** Importa MapLibre recién cuando una pantalla lo necesita: no pesa en el resto de la app. */
export async function cargarMapLibre() {
  cargarEstilos();
  const modulo = await import('maplibre-gl');
  // Según el empaquetador, el módulo llega con o sin `default`.
  const ml = ((modulo as { default?: typeof modulo }).default ?? modulo) as typeof modulo;
  // El empaquetador no resuelve el worker por su cuenta: se sirve desde /vendor.
  ml.setWorkerUrl('/vendor/maplibre-gl-worker.mjs');
  return ml;
}
