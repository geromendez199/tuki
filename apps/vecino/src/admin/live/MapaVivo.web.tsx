// Mapa de Operación en vivo con MapLibre GL y teselas de OpenStreetMap (sin costo, sin clave).
// MapLibre se carga recién al abrir esta pantalla: no pesa en el resto de la app.
import { createElement, useEffect, useRef, useState } from 'react';
import { CENTRO_RAFAELA } from '@tuki/core/src/domain/live';
import type { PropsMapaVivo } from './tipos';

type Mapa = import('maplibre-gl').Map;
type GeoJSONSource = import('maplibre-gl').GeoJSONSource;

const ESTILO = {
  version: 8 as const,
  sources: {
    osm: { type: 'raster' as const, tiles: ['https://tile-a.openstreetmap.fr/hot/{z}/{x}/{y}.png'], tileSize: 256, maxzoom: 19, attribution: '© OpenStreetMap contributors · HOT' },
  },
  layers: [{ id: 'osm', type: 'raster' as const, source: 'osm' }],
};
const MARINO = '#002D69';
const AMARILLO = '#FFE374';
const ROJO = '#C62828';
const VERDE = '#2E7D32';
/** Estilos de MapLibre: se piden solo en esta pantalla (un import estático los metería en todas las páginas). */
function cargarEstilos() {
  if (document.getElementById('maplibre-estilos')) return;
  const l = document.createElement('link');
  l.id = 'maplibre-estilos';
  l.rel = 'stylesheet';
  l.href = '/vendor/maplibre-gl.css';
  document.head.appendChild(l);
}
const vacio = { type: 'FeatureCollection' as const, features: [] as never[] };

export function MapaVivo({ comercios, repartidores, clientes, foco }: PropsMapaVivo) {
  const host = useRef<HTMLElement | null>(null);
  const mapa = useRef<Mapa | null>(null);
  const encuadrado = useRef(false);
  const [listo, setListo] = useState(false);
  const [falla, setFalla] = useState(false);

  useEffect(() => {
    let vivo = true;
    (async () => {
      try {
        cargarEstilos();
        const modulo = await import('maplibre-gl');
        // Según el empaquetador, el módulo llega con o sin `default`.
        const ml = ((modulo as { default?: typeof modulo }).default ?? modulo) as typeof modulo;
        if (!vivo || !host.current) return;
        // El empaquetador no resuelve el worker por su cuenta: se sirve desde /vendor.
        ml.setWorkerUrl('/vendor/maplibre-gl-worker.mjs');
        const m = new ml.Map({ container: host.current, style: ESTILO, center: CENTRO_RAFAELA, zoom: 12.5, attributionControl: { compact: true } });
        m.addControl(new ml.NavigationControl({ showCompass: false }), 'top-right');
        m.on('load', () => {
          for (const id of ['clientes', 'comercios', 'repartidores']) m.addSource(id, { type: 'geojson', data: vacio });
          m.addLayer({ id: 'clientes', type: 'circle', source: 'clientes', paint: { 'circle-radius': 5, 'circle-color': '#6B7280', 'circle-stroke-width': 2, 'circle-stroke-color': '#fff' } });
          m.addLayer({ id: 'comercios', type: 'circle', source: 'comercios', paint: {
            'circle-radius': ['min', 16, ['+', 7, ['*', 2, ['get', 'pedidos']]]],
            'circle-color': ['case', ['get', 'conProblema'], ROJO, MARINO], 'circle-stroke-width': 2, 'circle-stroke-color': '#fff' } });
          m.addLayer({ id: 'repartidores', type: 'circle', source: 'repartidores', paint: {
            'circle-radius': 8,
            'circle-color': ['case', ['get', 'parado'], ROJO, ['==', ['get', 'presencia'], 'online_busy'], VERDE, AMARILLO],
            'circle-stroke-width': 3, 'circle-stroke-color': MARINO } });
          for (const id of ['comercios', 'repartidores', 'clientes']) {
            m.on('mouseenter', id, () => { m.getCanvas().style.cursor = 'pointer'; });
            m.on('mouseleave', id, () => { m.getCanvas().style.cursor = ''; });
            m.on('click', id, (e) => {
              const f = e.features?.[0];
              if (!f || f.geometry.type !== 'Point') return;
              const caja = document.createElement('div');
              caja.textContent = String(f.properties?.rotulo ?? '');
              new ml.Popup({ closeButton: true, offset: 10 }).setLngLat(f.geometry.coordinates as [number, number]).setDOMContent(caja).addTo(m);
            });
          }
          setListo(true);
        });
        mapa.current = m;
      } catch {
        if (vivo) setFalla(true);
      }
    })();
    return () => {
      vivo = false;
      mapa.current?.remove();
      mapa.current = null;
    };
  }, []);

  useEffect(() => {
    const m = mapa.current;
    if (!listo || !m) return;
    const punto = (lng: number, lat: number, properties: Record<string, unknown>) => ({ type: 'Feature' as const, geometry: { type: 'Point' as const, coordinates: [lng, lat] }, properties });
    const fijar = (id: string, features: ReturnType<typeof punto>[]) => (m.getSource(id) as GeoJSONSource | undefined)?.setData({ type: 'FeatureCollection', features });
    fijar('comercios', comercios.map((c) => punto(c.lng, c.lat, { pedidos: c.pedidos, conProblema: c.conProblema, rotulo: `${c.nombre}: ${c.pedidos} ${c.pedidos === 1 ? 'pedido' : 'pedidos'} en curso${c.conProblema ? ' · hay un envío sin repartidor' : ''}` })));
    fijar('clientes', clientes.map((c) => punto(c.lng, c.lat, { rotulo: `Destino del pedido de ${c.nombre}` })));
    fijar('repartidores', repartidores.map((r) => punto(r.lng, r.lat, {
      presencia: r.presencia, parado: !!r.parado_desde && Date.now() - new Date(r.parado_desde).getTime() > 7 * 60_000,
      rotulo: `${r.nombre} (${r.vehiculo}) · ${r.presencia === 'online_busy' ? 'con una entrega' : 'libre'}`,
    })));
    if (!encuadrado.current) {
      const pts = [...comercios, ...repartidores, ...clientes];
      if (pts.length > 0) {
        encuadrado.current = true;
        const lngs = pts.map((p) => p.lng), lats = pts.map((p) => p.lat);
        m.fitBounds([[Math.min(...lngs), Math.min(...lats)], [Math.max(...lngs), Math.max(...lats)]], { padding: 48, maxZoom: 15, duration: 0 });
      }
    }
  }, [listo, comercios, repartidores, clientes]);

  useEffect(() => {
    if (listo && foco && mapa.current) mapa.current.flyTo({ center: [foco.lng, foco.lat], zoom: 15, duration: 600 });
  }, [listo, foco]);

  if (falla) return createElement('div', { style: { padding: 16 } }, 'No pudimos cargar el mapa. El tablero de abajo sigue funcionando.');
  return createElement('div', { ref: host, role: 'img', 'aria-label': 'Mapa de Rafaela con comercios, destinos y repartidores. La misma información está en las listas de abajo.', style: { width: '100%', height: '100%' } });
}
