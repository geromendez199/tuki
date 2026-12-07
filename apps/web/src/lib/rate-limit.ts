import { NextResponse } from 'next/server';

// Limitador de tasa por IP con ventana deslizante, en memoria.
// Límite conocido: en Vercel cada instancia serverless tiene su propia memoria, así que el tope real es "por instancia".
// Frena ráfagas y fuerza bruta desde una IP; el bloqueo por clave fallida del DNI vive en la base y no depende de esto.
const MAX_CLAVES = 5000;
const golpes = new Map<string, number[]>();

export function ipDe(req: Request): string {
  const reenviada = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  return reenviada || req.headers.get('x-real-ip')?.trim() || 'desconocida';
}

/** Registra un intento y devuelve los segundos a esperar si se pasó del tope, o 0 si puede seguir. */
export function consumir(clave: string, max: number, ventanaMs: number, ahora = Date.now()): number {
  const desde = ahora - ventanaMs;
  const previos = (golpes.get(clave) ?? []).filter((t) => t > desde);
  if (previos.length >= max) {
    golpes.delete(clave);
    golpes.set(clave, previos); // reubica al final: el Map conserva orden de inserción (LRU)
    return Math.max(1, Math.ceil((previos[0] + ventanaMs - ahora) / 1000));
  }
  previos.push(ahora);
  golpes.delete(clave);
  golpes.set(clave, previos);
  if (golpes.size > MAX_CLAVES) golpes.delete(golpes.keys().next().value as string);
  return 0;
}

/** Devuelve una respuesta 429 con Retry-After si la IP excedió el tope; null si puede seguir. */
export function limitarPorIp(req: Request, ambito: string, max = 10, ventanaMs = 60_000): NextResponse | null {
  const espera = consumir(`${ambito}:${ipDe(req)}`, max, ventanaMs);
  if (!espera) return null;
  return NextResponse.json(
    { error: 'demasiados_intentos', mensaje: `Hiciste demasiados intentos. Probá de nuevo en ${espera} s.` },
    { status: 429, headers: { 'Retry-After': String(espera) } },
  );
}

/** Solo para pruebas. */
export function reiniciarLimitador() {
  golpes.clear();
}
