import { coincide } from './busqueda';
import type { Local, MenuItem } from './types';

export interface Hallazgo {
  clave: string;
  tipo: 'local' | 'plato';
  local: Local;
  plato?: MenuItem;
}

// Busca por nombre de local o por plato/producto, tolerando tildes, mayúsculas y plurales.
export function buscarOfertas(consulta: string, locales: Local[]): Hallazgo[] {
  const q = consulta.trim();
  if (!q) return [];
  const out: Hallazgo[] = [];
  for (const local of locales) {
    if (coincide(q, `${local.nombre} ${local.rubro} ${(local.servicios ?? []).map((sv) => `${sv.nombre} ${sv.descripcion}`).join(' ')}`)) out.push({ clave: `local-${local.id}`, tipo: 'local', local });
    for (const plato of local.menu) {
      if (coincide(q, `${plato.nombre} ${plato.descripcion}`)) {
        out.push({ clave: `plato-${plato.id}`, tipo: 'plato', local, plato });
      }
    }
  }
  return out;
}

export function localCoincide(consulta: string, local: Local): boolean {
  const q = consulta.trim();
  if (!q) return true;
  return coincide(q, `${local.nombre} ${local.menu.map((m) => `${m.nombre} ${m.descripcion}`).join(' ')}`);
}
