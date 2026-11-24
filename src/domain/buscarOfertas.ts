import { LOCALES, PROPUESTAS } from './catalog';
import { coincide } from './busqueda';
import type { Local, MenuItem } from './types';

export interface Hallazgo {
  clave: string;
  tipo: 'local' | 'plato';
  local: Local;
  plato?: MenuItem;
  propuestaId?: string;
}

// Busca por nombre de local o por plato. Devuelve lugares con su propuesta de cena cuando existe.
export function buscarOfertas(consulta: string): Hallazgo[] {
  const q = consulta.trim();
  if (!q) return [];
  const out: Hallazgo[] = [];
  for (const local of LOCALES) {
    const propuestaId = PROPUESTAS.find((p) => p.localId === local.id)?.id;
    if (coincide(q, local.nombre)) out.push({ clave: `local-${local.id}`, tipo: 'local', local, propuestaId });
    for (const plato of local.menu) {
      if (coincide(q, `${plato.nombre} ${plato.descripcion}`)) {
        out.push({ clave: `plato-${plato.id}`, tipo: 'plato', local, plato, propuestaId });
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
