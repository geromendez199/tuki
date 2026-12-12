import { NextResponse } from 'next/server';
import {
  analizarConsulta,
  CAJA_ARGENTINA,
  combinarSugerencias,
  direccionesDesdePhoton,
  type ConsultaDireccion,
  type DireccionSugerida,
} from '@tuki/core/src/domain/direcciones';

// Autocompletado de direcciones de Argentina. Consulta Photon (datos de OpenStreetMap), un servicio gratuito y sin clave,
// desde el servidor: el navegador solo habla con Tuki, la CSP no cambia y se puede limitar el uso.
// PHOTON_URL permite apuntar a una instancia propia o a una de pruebas.
//
// OpenStreetMap casi no tiene números de puerta en Argentina. Por eso se busca la dirección completa y, si no aparece con su
// número, se busca la calle sola: la persona ve su calle con el número que escribió, marcada como aproximada.
export const dynamic = 'force-dynamic';

const PHOTON_URL = process.env.PHOTON_URL ?? 'https://photon.komoot.io/api/';
const MIN = 3;
const MAX = 120;

// Límite por IP, en memoria de la instancia: frena el abuso casual, no es una defensa distribuida.
const VENTANA_MS = 60_000;
const MAX_POR_VENTANA = 60;
const usos = new Map<string, { desde: number; n: number }>();

function excedeLimite(ip: string, ahora: number): boolean {
  if (usos.size > 5000) {
    for (const [k, v] of usos) if (ahora - v.desde > VENTANA_MS) usos.delete(k);
  }
  const u = usos.get(ip);
  if (!u || ahora - u.desde > VENTANA_MS) {
    usos.set(ip, { desde: ahora, n: 1 });
    return false;
  }
  u.n += 1;
  return u.n > MAX_POR_VENTANA;
}

// Caché por instancia: la misma consulta no vuelve a salir a Photon durante 10 minutos (uso razonable del servicio público).
const CACHE_MS = 10 * 60_000;
const CACHE_MAX = 300;
const cache = new Map<string, { hasta: number; lista: DireccionSugerida[] }>();

async function buscarEnPhoton(texto: string): Promise<DireccionSugerida[]> {
  const guardada = cache.get(texto);
  if (guardada && guardada.hasta > Date.now()) return guardada.lista;

  const url = new URL(PHOTON_URL);
  url.searchParams.set('q', texto);
  url.searchParams.set('limit', '15');
  url.searchParams.set('bbox', `${CAJA_ARGENTINA.oeste},${CAJA_ARGENTINA.sur},${CAJA_ARGENTINA.este},${CAJA_ARGENTINA.norte}`);
  // Solo puertas y calles: sin ciudades, barrios ni comercios que ensucian la lista.
  url.searchParams.append('layer', 'house');
  url.searchParams.append('layer', 'street');

  // El servicio público a veces corta una consulta: se reintenta una vez.
  let ultimoError: unknown;
  for (let intento = 0; intento < 2; intento++) {
    try {
      const r = await fetch(url, {
        headers: { Accept: 'application/json', 'User-Agent': 'Tuki/1.0 (autocompletado de direcciones de locales)' },
        signal: AbortSignal.timeout(4500),
        cache: 'no-store',
      });
      if (!r.ok) throw new Error(`photon ${r.status}`);
      const lista = direccionesDesdePhoton(await r.json());
      if (cache.size >= CACHE_MAX) cache.delete(cache.keys().next().value as string);
      cache.set(texto, { hasta: Date.now() + CACHE_MS, lista });
      return lista;
    } catch (e) {
      ultimoError = e;
    }
  }
  throw ultimoError;
}

async function sugerir(c: ConsultaDireccion): Promise<DireccionSugerida[]> {
  const completa = await buscarEnPhoton(c.texto);
  const listas = [completa];
  let resultado = combinarSugerencias(c, listas);
  // Con número escrito y sin ninguna puerta exacta, se suma la búsqueda de la calle sola (el número no suele estar en el mapa).
  if (c.numero && !resultado.some((d) => !d.aproximada)) {
    try {
      listas.push(await buscarEnPhoton(c.textoSinNumero));
      resultado = combinarSugerencias(c, listas);
    } catch {
      // Con lo que ya hay alcanza.
    }
  }
  return resultado;
}

export async function GET(req: Request) {
  const q = (new URL(req.url).searchParams.get('q') ?? '').replace(/[\p{Cc}]/gu, ' ').replace(/\s+/g, ' ').trim();
  if (q.length < MIN) return NextResponse.json({ sugerencias: [] });
  if (q.length > MAX) return NextResponse.json({ error: 'consulta_larga' }, { status: 400 });

  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'sin-ip';
  if (excedeLimite(ip, Date.now())) {
    return NextResponse.json({ error: 'demasiadas_consultas' }, { status: 429, headers: { 'Retry-After': '30' } });
  }

  const consulta = analizarConsulta(q);
  if (consulta.palabras.length === 0) return NextResponse.json({ sugerencias: [] });

  try {
    return NextResponse.json({ sugerencias: await sugerir(consulta) }, { headers: { 'Cache-Control': 'private, max-age=120' } });
  } catch {
    return NextResponse.json({ error: 'servicio_no_disponible' }, { status: 502 });
  }
}
