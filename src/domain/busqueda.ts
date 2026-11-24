// Búsqueda tolerante a mayúsculas, tildes y plurales frecuentes.
export function normalizar(texto: string): string {
  return texto
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9ñ\s]/g, ' ')
    .trim();
}

// Quita la "s" final de palabras largas: "tartas" → "tarta", "pizzas" → "pizza".
function raizPalabra(p: string): string {
  return p.length > 4 && p.endsWith('s') ? p.slice(0, -1) : p;
}

export function tokens(texto: string): string[] {
  return normalizar(texto)
    .split(/\s+/)
    .filter(Boolean)
    .map(raizPalabra);
}

// Coincide si todas las palabras de la consulta aparecen en el texto indexado.
export function coincide(consulta: string, indice: string): boolean {
  const indexTokens = new Set(tokens(indice));
  const indexTexto = normalizar(indice);
  return tokens(consulta).every((t) => indexTokens.has(t) || indexTexto.includes(t));
}
