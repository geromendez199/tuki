// Direcciones de Argentina para el alta de locales. Sin dependencias de servidor ni de red:
// convierte la respuesta del servicio de autocompletado (Photon, datos de OpenStreetMap) en sugerencias
// que ya traen calle, número, ciudad, provincia y coordenadas.

export const PROVINCIAS_AR = [
  'Buenos Aires', 'Catamarca', 'Chaco', 'Chubut', 'Ciudad Autónoma de Buenos Aires', 'Córdoba', 'Corrientes',
  'Entre Ríos', 'Formosa', 'Jujuy', 'La Pampa', 'La Rioja', 'Mendoza', 'Misiones', 'Neuquén', 'Río Negro',
  'Salta', 'San Juan', 'San Luis', 'Santa Cruz', 'Santa Fe', 'Santiago del Estero', 'Tierra del Fuego', 'Tucumán',
] as const;

export type Provincia = (typeof PROVINCIAS_AR)[number];

/** Rectángulo que contiene a Argentina continental, Tierra del Fuego e islas del Atlántico Sur que administra. Oeste, sur, este, norte. */
export const CAJA_ARGENTINA = { oeste: -73.7, sur: -55.2, este: -53.5, norte: -21.7 } as const;

export interface DireccionSugerida {
  /** Clave estable para listas (tipo y número de objeto de OpenStreetMap). */
  id: string;
  calle: string;
  numero: string | null;
  barrio: string | null;
  ciudad: string;
  provincia: Provincia;
  codigoPostal: string | null;
  latitud: number;
  longitud: number;
}

const sinAcentos = (t: string): string =>
  t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();

const ALIAS_PROVINCIA: Record<string, Provincia> = {
  'ciudad de buenos aires': 'Ciudad Autónoma de Buenos Aires',
  'autonomous city of buenos aires': 'Ciudad Autónoma de Buenos Aires',
  'capital federal': 'Ciudad Autónoma de Buenos Aires',
  caba: 'Ciudad Autónoma de Buenos Aires',
  'buenos aires province': 'Buenos Aires',
  'tierra del fuego antartida e islas del atlantico sur': 'Tierra del Fuego',
  'tierra del fuego, antartida e islas del atlantico sur': 'Tierra del Fuego',
};

const POR_NORMALIZADO = new Map<string, Provincia>(PROVINCIAS_AR.map((p) => [sinAcentos(p), p]));

/** Lleva el texto de una provincia ("Provincia de Santa Fe", "cordoba", "CABA") al nombre exacto de la lista, o null. */
export function normalizarProvincia(texto: string | null | undefined): Provincia | null {
  if (!texto) return null;
  let t = sinAcentos(texto).replace(/^provincia (de|del) /, '');
  t = t.replace(/^la provincia (de|del) /, '');
  return ALIAS_PROVINCIA[t] ?? POR_NORMALIZADO.get(t) ?? null;
}

/** "Belgrano 120", o solo la calle si no hay número. */
export function formatearCalleNumero(calle: string, numero: string | null): string {
  return numero ? `${calle} ${numero}` : calle;
}

/** Lo que se guarda como dirección del local: calle y número. La ciudad va aparte. */
export function textoDireccion(d: Pick<DireccionSugerida, 'calle' | 'numero'>): string {
  return formatearCalleNumero(d.calle, d.numero);
}

/** Segunda línea de una sugerencia: barrio (si hay), ciudad y provincia. */
export function detalleDireccion(d: Pick<DireccionSugerida, 'barrio' | 'ciudad' | 'provincia'>): string {
  const lugar = d.barrio && sinAcentos(d.barrio) !== sinAcentos(d.ciudad) ? `${d.barrio}, ${d.ciudad}` : d.ciudad;
  return `${lugar}, ${d.provincia}`;
}

const texto = (v: unknown, max = 120): string | null => {
  if (typeof v !== 'string') return null;
  const t = v.replace(/[\p{Cc}<>]/gu, '').replace(/\s+/g, ' ').trim();
  return t.length >= 1 && t.length <= max ? t : null;
};

const enCaja = (lat: number, lon: number): boolean =>
  lat >= CAJA_ARGENTINA.sur && lat <= CAJA_ARGENTINA.norte && lon >= CAJA_ARGENTINA.oeste && lon <= CAJA_ARGENTINA.este;

/** Una feature de Photon (GeoJSON) → sugerencia, o null si no es una dirección completa de Argentina. */
export function direccionDesdeFeature(feature: unknown): DireccionSugerida | null {
  if (typeof feature !== 'object' || feature === null) return null;
  const f = feature as { properties?: Record<string, unknown>; geometry?: { coordinates?: unknown } };
  const p = f.properties;
  const c = f.geometry?.coordinates;
  if (!p || !Array.isArray(c) || typeof c[0] !== 'number' || typeof c[1] !== 'number') return null;
  const longitud = c[0];
  const latitud = c[1];
  if (!Number.isFinite(latitud) || !Number.isFinite(longitud) || !enCaja(latitud, longitud)) return null;
  if (typeof p.countrycode === 'string' && p.countrycode.toUpperCase() !== 'AR') return null;

  const esCalle = p.type === 'street';
  const calle = texto(p.street) ?? (esCalle ? texto(p.name) : null);
  if (!calle) return null;
  const numero = texto(p.housenumber, 12);
  const provincia = normalizarProvincia(texto(p.state));
  const ciudad = texto(p.city) ?? texto(p.locality) ?? texto(p.county) ?? (provincia === 'Ciudad Autónoma de Buenos Aires' ? 'Buenos Aires' : null);
  if (!provincia || !ciudad) return null;

  const osmId = typeof p.osm_id === 'number' || typeof p.osm_id === 'string' ? String(p.osm_id) : `${latitud.toFixed(5)},${longitud.toFixed(5)}`;
  const osmTipo = typeof p.osm_type === 'string' ? p.osm_type : 'x';
  return {
    id: `${osmTipo}${osmId}`,
    calle,
    numero,
    barrio: texto(p.district) ?? texto(p.suburb),
    ciudad,
    provincia,
    codigoPostal: texto(p.postcode, 12),
    latitud: Number(latitud.toFixed(6)),
    longitud: Number(longitud.toFixed(6)),
  };
}

/** Respuesta completa de Photon → sugerencias únicas (misma calle, número, ciudad y provincia aparecen una vez). */
export function sugerenciasDesdePhoton(respuesta: unknown, maximo = 6): DireccionSugerida[] {
  const features = (respuesta as { features?: unknown } | null)?.features;
  if (!Array.isArray(features)) return [];
  const vistas = new Set<string>();
  const salida: DireccionSugerida[] = [];
  for (const f of features) {
    const d = direccionDesdeFeature(f);
    if (!d) continue;
    const clave = sinAcentos(`${d.calle}|${d.numero ?? ''}|${d.ciudad}|${d.provincia}`);
    if (vistas.has(clave)) continue;
    vistas.add(clave);
    salida.push(d);
    if (salida.length >= maximo) break;
  }
  return salida;
}
