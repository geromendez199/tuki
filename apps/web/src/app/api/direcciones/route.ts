import { NextResponse } from 'next/server';
import { CAJA_ARGENTINA, sugerenciasDesdePhoton } from '@tuki/core/src/domain/direcciones';

// Autocompletado de direcciones de Argentina. Consulta Photon (datos de OpenStreetMap), un servicio gratuito y sin clave,
// desde el servidor: el navegador solo habla con Tuki, la CSP no cambia y se puede limitar el uso.
// PHOTON_URL permite apuntar a una instancia propia o a una de pruebas.
export const dynamic = 'force-dynamic';

const PHOTON_URL = process.env.PHOTON_URL ?? 'https://photon.komoot.io/api/';
const MIN = 3;
const MAX = 120;

// Límite por IP, en memoria de la instancia: frena el abuso casual, no es una defensa distribuida.
const VENTANA_MS = 60_000;
const MAX_POR_VENTANA = 40;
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

export async function GET(req: Request) {
  const q = (new URL(req.url).searchParams.get('q') ?? '').replace(/[\p{Cc}]/gu, ' ').replace(/\s+/g, ' ').trim();
  if (q.length < MIN) return NextResponse.json({ sugerencias: [] });
  if (q.length > MAX) return NextResponse.json({ error: 'consulta_larga' }, { status: 400 });

  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'sin-ip';
  if (excedeLimite(ip, Date.now())) {
    return NextResponse.json({ error: 'demasiadas_consultas' }, { status: 429, headers: { 'Retry-After': '30' } });
  }

  const url = new URL(PHOTON_URL);
  url.searchParams.set('q', q);
  url.searchParams.set('limit', '10');
  url.searchParams.set('bbox', `${CAJA_ARGENTINA.oeste},${CAJA_ARGENTINA.sur},${CAJA_ARGENTINA.este},${CAJA_ARGENTINA.norte}`);

  try {
    const r = await fetch(url, {
      headers: { Accept: 'application/json', 'User-Agent': 'Tuki/1.0 (autocompletado de direcciones de locales)' },
      signal: AbortSignal.timeout(5000),
      cache: 'no-store',
    });
    if (!r.ok) return NextResponse.json({ error: 'servicio_no_disponible' }, { status: 502 });
    const sugerencias = sugerenciasDesdePhoton(await r.json());
    return NextResponse.json({ sugerencias }, { headers: { 'Cache-Control': 'private, max-age=300' } });
  } catch {
    return NextResponse.json({ error: 'servicio_no_disponible' }, { status: 502 });
  }
}
