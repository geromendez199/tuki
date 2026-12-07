import { createHash, timingSafeEqual } from 'node:crypto';

/** Compara dos secretos en tiempo constante. Se comparan los SHA-256 para que la longitud tampoco se filtre. */
export function secretosIguales(recibido: string | null | undefined, esperado: string | null | undefined): boolean {
  if (!recibido || !esperado) return false;
  const a = createHash('sha256').update(recibido).digest();
  const b = createHash('sha256').update(esperado).digest();
  return timingSafeEqual(a, b);
}
