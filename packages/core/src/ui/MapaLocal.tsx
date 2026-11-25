// Mapa del local con teselas OpenStreetMap HOT (© OpenStreetMap contributors, estilo de la comunidad humanitaria).
// Sin dependencias nativas: son imágenes de teselas sobre un contenedor. Decorativo: la dirección se lee en el texto.
import React, { useState } from 'react';
import { Image, View, type LayoutChangeEvent } from 'react-native';
import { Texto } from './Texto';
import { useTema } from './tema';
import { espacio, radio } from './tokens';

const TESELA = 256;
const ZOOM = 17;
// Clave pública de MapTiler (EXPO_PUBLIC_MAPTILER_KEY, restringida al dominio en el panel de MapTiler).
// Sin clave, se usa OpenStreetMap HOT, que no requiere cuenta.
const CLAVE_MAPTILER = process.env.EXPO_PUBLIC_MAPTILER_KEY ?? '';
const BASE = CLAVE_MAPTILER ? 'https://api.maptiler.com/maps/streets-v2/256' : 'https://tile-a.openstreetmap.fr/hot';
const SUFIJO = CLAVE_MAPTILER ? `?key=${CLAVE_MAPTILER}` : '';
const ATRIBUCION = CLAVE_MAPTILER ? '© MapTiler © OpenStreetMap' : '© OpenStreetMap contributors · HOT';

// Proyección Web Mercator: coordenadas en píxeles del mundo para un zoom dado.
export function proyectar(lat: number, lng: number, z: number): { x: number; y: number } {
  const escala = 2 ** z * TESELA;
  const rad = (lat * Math.PI) / 180;
  return {
    x: ((lng + 180) / 360) * escala,
    y: ((1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2) * escala,
  };
}

// Teselas que cubren el contenedor, con el punto centrado.
export function teselasPara(lat: number, lng: number, ancho: number, alto: number, z = ZOOM) {
  const n = 2 ** z;
  const centro = proyectar(lat, lng, z);
  const izq = centro.x - ancho / 2;
  const arr = centro.y - alto / 2;
  const out: { x: number; y: number; url: string; left: number; top: number }[] = [];
  for (let tx = Math.floor(izq / TESELA); tx <= Math.floor((izq + ancho) / TESELA); tx++) {
    for (let ty = Math.floor(arr / TESELA); ty <= Math.floor((arr + alto) / TESELA); ty++) {
      if (ty < 0 || ty >= n) continue;
      const x = ((tx % n) + n) % n;
      out.push({ x, y: ty, url: `${BASE}/${z}/${x}/${ty}.png${SUFIJO}`, left: tx * TESELA - izq, top: ty * TESELA - arr });
    }
  }
  return out;
}

export function MapaLocal({ lat, lng, nombre, alto = 180 }: { lat: number; lng: number; nombre: string; alto?: number }) {
  const { c } = useTema();
  const [ancho, setAncho] = useState(0);
  const medir = (e: LayoutChangeEvent) => {
    const w = Math.round(e.nativeEvent.layout.width);
    if (w !== ancho) setAncho(w);
  };
  const teselas = ancho > 0 ? teselasPara(lat, lng, ancho, alto) : [];
  return (
    <View
      onLayout={medir}
      accessible
      accessibilityRole="image"
      accessibilityLabel={`Mapa de ubicación de ${nombre}`}
      style={{ height: alto, borderRadius: radio.lg, overflow: 'hidden', backgroundColor: c.superficieHundida }}
    >
      {teselas.map((t) => (
        <Image
          key={`${t.x}-${t.y}`}
          source={{ uri: t.url }}
          accessible={false}
          style={{ position: 'absolute', left: t.left, top: t.top, width: TESELA, height: TESELA }}
        />
      ))}
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          left: ancho / 2 - 11,
          top: alto / 2 - 11,
          width: 22,
          height: 22,
          borderRadius: 11,
          backgroundColor: c.acento,
          borderWidth: 3,
          borderColor: c.texto,
        }}
      />
      <View style={{ position: 'absolute', right: espacio[2], bottom: espacio[2], backgroundColor: c.fondo, borderRadius: radio.sm, paddingHorizontal: espacio[2], paddingVertical: 2 }}>
        <Texto variante="nota" tono="secundario">
          {ATRIBUCION}
        </Texto>
      </View>
    </View>
  );
}
