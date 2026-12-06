// Latencia simulada para verificar la UI en condiciones de red reales.
// TODO: eliminar cuando las consultas vayan a Supabase (la latencia real la pone la red).
const MIN_MS = 300;
const MAX_MS = 500;

export function simularLatencia(): Promise<void> {
  const ms = MIN_MS + Math.random() * (MAX_MS - MIN_MS);
  return new Promise((resolver) => setTimeout(resolver, ms));
}
