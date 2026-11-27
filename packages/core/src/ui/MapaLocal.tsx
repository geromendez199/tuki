// Mapa del local con teselas de MapTiler u OpenStreetMap y alternativas ante errores de carga.
// Sin dependencias nativas: son imágenes de teselas sobre un contenedor. Decorativo: la dirección se lee en el texto.
import { useState } from 'react';
import { Image, View, type LayoutChangeEvent } from 'react-native';
import { Icon } from './Icon';
import { Texto } from './Texto';
import { useTema } from './tema';
import { espacio, radio } from './tokens';

const TESELA = 256;
const ZOOM = 17;
// Clave pública de MapTiler (EXPO_PUBLIC_MAPTILER_KEY, restringida al dominio en el panel de MapTiler).
// Sin clave, se usa OpenStreetMap HOT, que no requiere cuenta.
const CLAVE_MAPTILER = process.env.EXPO_PUBLIC_MAPTILER_KEY ?? '';
const proveedores = [
  ...(CLAVE_MAPTILER ? [{ base: 'https://api.maptiler.com/maps/streets-v2/256', sufijo: `?key=${CLAVE_MAPTILER}`, atribucion: '© MapTiler © OpenStreetMap' }] : []),
  { base: 'https://tile.openstreetmap.org', sufijo: '', atribucion: '© OpenStreetMap contributors' },
  { base: 'https://tile-a.openstreetmap.fr/hot', sufijo: '', atribucion: '© OpenStreetMap contributors · HOT' },
];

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
export function teselasPara(lat: number, lng: number, ancho: number, alto: number, z = ZOOM, proveedor = proveedores[0]) {
  const n = 2 ** z;
  const centro = proyectar(lat, lng, z);
  const izq = centro.x - ancho / 2;
  const arr = centro.y - alto / 2;
  const out: { x: number; y: number; url: string; left: number; top: number }[] = [];
  for (let tx = Math.floor(izq / TESELA); tx <= Math.floor((izq + ancho) / TESELA); tx++) {
    for (let ty = Math.floor(arr / TESELA); ty <= Math.floor((arr + alto) / TESELA); ty++) {
      if (ty < 0 || ty >= n) continue;
      const x = ((tx % n) + n) % n;
      out.push({ x, y: ty, url: `${proveedor.base}/${z}/${x}/${ty}.png${proveedor.sufijo}`, left: tx * TESELA - izq, top: ty * TESELA - arr });
    }
  }
  return out;
}

export function MapaLocal({ lat, lng, nombre, alto = 180 }: { lat: number; lng: number; nombre: string; alto?: number }) {
  const { c } = useTema();
  const [ancho, setAncho] = useState(0);
  const [indiceProveedor, setIndiceProveedor] = useState(0);
  const proveedor = proveedores[indiceProveedor];
  const medir = (e: LayoutChangeEvent) => {
    const w = Math.round(e.nativeEvent.layout.width);
    if (w !== ancho) setAncho(w);
  };
  const teselas = ancho > 0 && proveedor ? teselasPara(lat, lng, ancho, alto, ZOOM, proveedor) : [];
  return (
    <View
      onLayout={medir}
      accessible
      accessibilityRole="image"
      accessibilityLabel={!proveedor ? `Mapa no disponible para ${nombre}` : `Mapa de ubicación de ${nombre}`}
      style={{ height: alto, borderRadius: radio.lg, overflow: 'hidden', backgroundColor: c.superficieHundida }}
    >
      {teselas.map((t) => (
        <Image
          key={t.url}
          source={{ uri: t.url }}
          accessible={false}
          onError={() => setIndiceProveedor((actual) => actual === indiceProveedor ? actual + 1 : actual)}
          style={{ position: 'absolute', left: t.left, top: t.top, width: TESELA, height: TESELA }}
        />
      ))}
      {!proveedor ? (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: espacio[2], padding: espacio[3] }}>
          <Icon name="lugar" color={c.texto2} />
          <Texto variante="nota" tono="secundario" centrado>El mapa no cargó. Consultá la dirección debajo.</Texto>
        </View>
      ) : (
        <>
          <View
            pointerEvents="none"
            style={{ position: 'absolute', left: '50%', top: '50%', marginLeft: -16, marginTop: -30 }}
          >
            <Icon name="lugar" size={32} color="#002D69" relleno="#FFFFFF" />
          </View>
          <View style={{ position: 'absolute', right: espacio[2], bottom: espacio[2], backgroundColor: c.fondo, borderRadius: radio.sm, paddingHorizontal: espacio[2], paddingVertical: 2 }}>
            <Texto variante="micro" tono="secundario">{proveedor.atribucion}</Texto>
          </View>
        </>
      )}
    </View>
  );
}
