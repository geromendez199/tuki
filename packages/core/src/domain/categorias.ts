// Categorías de productos con jerarquía: "Dermocosmética › Facial › Limpieza". Pura.
// Una selección puede ser un nivel completo ("Dermocosmética › Facial") y cubre todo lo que cuelga de él.
export const SEPARADOR_CATEGORIA = ' › ';

export function nivelesCategoria(categoria: string): string[] {
  return categoria.split(SEPARADOR_CATEGORIA).map((s) => s.trim()).filter(Boolean);
}

/** Principales (primer nivel) con sus subcategorías directas, en orden de aparición. */
export function jerarquiaCategorias(categorias: string[]): { nombre: string; ruta: string; hijos: { nombre: string; ruta: string }[] }[] {
  const tops = new Map<string, { nombre: string; ruta: string; hijos: Map<string, { nombre: string; ruta: string }> }>();
  for (const cat of categorias) {
    const niv = nivelesCategoria(cat);
    if (niv.length === 0) continue;
    const top = niv[0];
    if (!tops.has(top)) tops.set(top, { nombre: top, ruta: top, hijos: new Map() });
    const t = tops.get(top)!;
    if (niv.length > 1) {
      const hijo = niv[1];
      const ruta = [top, hijo].join(SEPARADOR_CATEGORIA);
      if (!t.hijos.has(hijo)) t.hijos.set(hijo, { nombre: hijo, ruta });
    }
  }
  return [...tops.values()].map((t) => ({ nombre: t.nombre, ruta: t.ruta, hijos: [...t.hijos.values()] }));
}

/** ¿La categoría de un producto cae dentro de la selección (nivel completo o subnivel)? */
export function perteneceA(categoria: string | null, seleccion: string | null): boolean {
  if (seleccion === null) return true;
  if (!categoria) return false;
  return categoria === seleccion || categoria.startsWith(seleccion + SEPARADOR_CATEGORIA);
}
