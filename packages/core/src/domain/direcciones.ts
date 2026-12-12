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
  /** Null cuando el número no figura en el mapa: se ubicó la calle, no la puerta. */
  latitud: number | null;
  longitud: number | null;
  /** true si el número lo escribió la persona y el mapa no lo tiene (se conserva tal cual). */
  aproximada: boolean;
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
    aproximada: false,
  };
}

/** Respuesta completa de Photon → direcciones argentinas completas, sin filtrar por la consulta. */
export function direccionesDesdePhoton(respuesta: unknown): DireccionSugerida[] {
  const features = (respuesta as { features?: unknown } | null)?.features;
  if (!Array.isArray(features)) return [];
  return features.map(direccionDesdeFeature).filter((d): d is DireccionSugerida => d !== null);
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Qué escribió la persona y cómo ordenar lo que devuelve el mapa
// ---------------------------------------------------------------------------------------------------------------------------------

const ABREVIATURAS: Record<string, string> = {
  bv: 'Bulevar', blvd: 'Bulevar', blv: 'Bulevar', bvar: 'Bulevar', bvd: 'Bulevar',
  av: 'Avenida', avda: 'Avenida', avd: 'Avenida',
  pje: 'Pasaje', diag: 'Diagonal',
  gral: 'General', cnel: 'Coronel', tte: 'Teniente', dr: 'Doctor', dra: 'Doctora', ing: 'Ingeniero', pte: 'Presidente',
  pres: 'Presidente', gdor: 'Gobernador', gob: 'Gobernador', int: 'Intendente', mons: 'Monseñor', pbro: 'Presbítero',
  bme: 'Bartolomé', sta: 'Santa', sto: 'Santo',
};

/** Palabras que nombran el tipo de vía. Varían entre fuentes ("Bulevar" y "Boulevard"), así que no se exige que coincidan. */
const TIPOS_DE_VIA = new Set(['calle', 'avenida', 'bulevar', 'boulevard', 'pasaje', 'diagonal', 'ruta', 'camino', 'peatonal']);
const PALABRAS_DE_NUMERO = new Set(['n', 'nro', 'num', 'numero', 'no']);

export interface ConsultaDireccion {
  /** Texto para el buscador: abreviaturas expandidas, sin comas. */
  texto: string;
  /** El mismo texto sin el número de puerta (para encontrar la calle aunque el número no esté en el mapa). */
  textoSinNumero: string;
  numero: string | null;
  /** Palabras que tienen que aparecer en la calle, el barrio, la ciudad o la provincia (sin acentos, sin tipo de vía). */
  palabras: string[];
}

/** Interpreta lo que se escribió: "Bv. Lehmann 1200, Rafaela" → texto, número y palabras a buscar. */
export function analizarConsulta(entrada: string): ConsultaDireccion {
  const crudas = entrada.replace(/[,;]/g, ' ').replace(/[\p{Cc}<>]/gu, ' ').split(/\s+/).filter(Boolean);
  const piezas: string[] = [];
  let numero: string | null = null;
  for (const cruda of crudas) {
    const limpia = cruda.replace(/[.°º]+$/u, '').replace(/^[.°º]+/u, '');
    if (!limpia) continue;
    const clave = sinAcentos(limpia);
    if (numero === null && /^\d{1,5}$/.test(clave)) {
      numero = clave;
      continue;
    }
    if (PALABRAS_DE_NUMERO.has(clave) && numero === null) continue;
    piezas.push(ABREVIATURAS[clave] ?? limpia);
  }
  const sinNumero = piezas.join(' ');
  const palabras = piezas.map(sinAcentos).filter((p) => p.length > 0 && !TIPOS_DE_VIA.has(p));
  return { texto: numero ? `${sinNumero} ${numero}`.trim() : sinNumero, textoSinNumero: sinNumero, numero, palabras };
}

const tokens = (t: string): string[] => sinAcentos(t).split(/[^a-z0-9]+/).filter(Boolean);

/**
 * Une y ordena lo que devolvieron una o más búsquedas:
 * - descarta lo que no coincide con lo escrito (cada palabra tiene que aparecer como inicio de alguna palabra de la dirección);
 * - si la persona escribió un número y el mapa no lo tiene, conserva la calle con ese número, marcada como aproximada;
 * - ordena por cuánto coincide la calle y la ciudad, y deja primero las que tienen el número exacto.
 */
export function combinarSugerencias(consulta: ConsultaDireccion, listas: DireccionSugerida[][], maximo = 6): DireccionSugerida[] {
  if (consulta.palabras.length === 0) return [];
  const puntuadas = new Map<string, { d: DireccionSugerida; puntos: number }>();

  for (const lista of listas) {
    for (const original of lista) {
      let d = original;
      if (consulta.numero) {
        if (d.numero === null) {
          d = { ...d, numero: consulta.numero, aproximada: true, latitud: null, longitud: null };
        } else if (!d.numero.startsWith(consulta.numero)) {
          continue;
        }
      }
      const calle = tokens(d.calle);
      const lugar = [...tokens(d.ciudad), ...tokens(d.provincia), ...tokens(d.barrio ?? '')];
      const todas = [...calle, ...lugar];
      if (!consulta.palabras.every((p) => todas.some((t) => t.startsWith(p)))) continue;

      let puntos = 0;
      consulta.palabras.forEach((p, i) => {
        if (calle.some((t) => t.startsWith(p))) puntos += i === 0 ? 4 : 3;
        else puntos += 2;
      });
      if (consulta.numero && d.numero === consulta.numero) puntos += d.aproximada ? 0 : 5;
      if (!d.aproximada) puntos += 1;

      const clave = sinAcentos(`${d.calle}|${d.numero ?? ''}|${d.ciudad}|${d.provincia}`);
      const previa = puntuadas.get(clave);
      if (!previa || puntos > previa.puntos) puntuadas.set(clave, { d, puntos });
    }
  }
  return [...puntuadas.values()].sort((a, b) => b.puntos - a.puntos).slice(0, maximo).map((x) => x.d);
}

/** Texto de apoyo de una sugerencia aproximada. */
export const AVISO_APROXIMADA = 'Calle encontrada, número sin ubicar en el mapa';
