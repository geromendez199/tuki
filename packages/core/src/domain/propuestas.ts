// Arma una propuesta de cena por local a partir de su menú real.
// Regla determinista: si se pide opción vegetariana, primero el plato vegetariano más barato;
// después, para las personas que faltan, el plato para compartir más grande que no sobre (y entre iguales, el más barato).
import { RUBRO_GASTRONOMIA } from './catalog';
import type { CriteriosCena, Local, MenuItem, PropuestaBase } from './types';

function agregar(lineas: Map<string, number>, item: MenuItem) {
  lineas.set(item.id, (lineas.get(item.id) ?? 0) + 1);
}

export function propuestaParaLocal(local: Local, c: Pick<CriteriosCena, 'personas' | 'vegetariano'>): PropuestaBase | null {
  const disponibles = local.menu.filter((m) => m.disponible && m.porciones > 0);
  if (disponibles.length === 0) return null;
  const lineas = new Map<string, number>();
  let restantes = Math.max(1, c.personas);

  if (c.vegetariano) {
    const veg = disponibles.filter((m) => m.vegetariano).sort((a, b) => a.precio - b.precio)[0];
    if (veg) {
      agregar(lineas, veg);
      restantes -= veg.porciones;
    }
  }

  let guarda = 0;
  while (restantes > 0 && guarda++ < 40) {
    const queEntran = disponibles.filter((m) => m.porciones <= restantes);
    const candidatos = queEntran.length > 0 ? queEntran : [...disponibles].sort((a, b) => a.porciones - b.porciones).slice(0, 1);
    const mayor = Math.max(...candidatos.map((m) => m.porciones));
    const elegido = candidatos.filter((m) => m.porciones === mayor).sort((a, b) => a.precio - b.precio)[0];
    agregar(lineas, elegido);
    restantes -= elegido.porciones;
  }

  return {
    id: `prop-${local.id}`,
    localId: local.id,
    lineas: [...lineas.entries()].map(([itemId, cantidad]) => ({ itemId, cantidad })),
  };
}

export function generarPropuestas(locales: Local[], c: Pick<CriteriosCena, 'personas' | 'vegetariano'>): PropuestaBase[] {
  return locales
    .filter((l) => l.rubro === RUBRO_GASTRONOMIA)
    .map((l) => propuestaParaLocal(l, c))
    .filter((p): p is PropuestaBase => p !== null);
}
