// Recorrido real del repartidor durante un pedido (puntos que informó su teléfono), con el comercio de origen.
import { createElement, useEffect, useRef, useState } from 'react';
import { CENTRO_RAFAELA } from '@tuki/core/src/domain/live';
import { cargarMapLibre, ESTILO } from '../live/maplibre.web';
import type { PropsMapaRuta } from './MapaRuta';

type Mapa = import('maplibre-gl').Map;

export function MapaRuta({ ruta, comercio }: PropsMapaRuta) {
  const host = useRef<HTMLElement | null>(null);
  const mapa = useRef<Mapa | null>(null);
  const [falla, setFalla] = useState(false);

  useEffect(() => {
    let vivo = true;
    (async () => {
      try {
        const ml = await cargarMapLibre();
        if (!vivo || !host.current) return;
        const puntos: [number, number][] = ruta.map((p) => [p.lng, p.lat]);
        const m = new ml.Map({ container: host.current, style: ESTILO, center: puntos[0] ?? CENTRO_RAFAELA, zoom: 14, attributionControl: { compact: true } });
        m.addControl(new ml.NavigationControl({ showCompass: false }), 'top-right');
        m.on('load', () => {
          const feat = (coordinates: [number, number], rotulo: string) => ({ type: 'Feature' as const, geometry: { type: 'Point' as const, coordinates }, properties: { rotulo } });
          const marcas = [
            ...(comercio ? [feat([comercio.lng, comercio.lat], 'Comercio')] : []),
            ...(puntos.length ? [feat(puntos[0], 'Primer punto registrado'), feat(puntos[puntos.length - 1], 'Último punto registrado')] : []),
          ];
          m.addSource('linea', { type: 'geojson', data: { type: 'Feature', geometry: { type: 'LineString', coordinates: puntos }, properties: {} } });
          m.addSource('marcas', { type: 'geojson', data: { type: 'FeatureCollection', features: marcas } });
          m.addLayer({ id: 'linea', type: 'line', source: 'linea', paint: { 'line-color': '#002D69', 'line-width': 4 }, layout: { 'line-cap': 'round', 'line-join': 'round' } });
          m.addLayer({ id: 'puntos', type: 'circle', source: 'linea', filter: ['==', '$type', 'Point'], paint: { 'circle-radius': 3, 'circle-color': '#002D69' } });
          m.addLayer({ id: 'marcas', type: 'circle', source: 'marcas', paint: {
            'circle-radius': 8, 'circle-stroke-width': 3, 'circle-stroke-color': '#fff',
            'circle-color': ['match', ['get', 'rotulo'], 'Comercio', '#002D69', 'Primer punto registrado', '#FFE374', '#2E7D32'] } });
          const todos = [...puntos, ...(comercio ? [[comercio.lng, comercio.lat] as [number, number]] : [])];
          if (todos.length > 1) {
            const lngs = todos.map((p) => p[0]), lats = todos.map((p) => p[1]);
            m.fitBounds([[Math.min(...lngs), Math.min(...lats)], [Math.max(...lngs), Math.max(...lats)]], { padding: 40, maxZoom: 16, duration: 0 });
          }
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
  }, [ruta, comercio]);

  if (falla) return createElement('div', { style: { padding: 16 } }, 'No pudimos cargar el mapa.');
  return createElement('div', { ref: host, role: 'img', 'aria-label': 'Mapa con el recorrido del repartidor durante el pedido. Los horarios y tiempos están en la lista.', style: { width: '100%', height: '100%' } });
}
