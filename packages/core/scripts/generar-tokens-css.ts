// Traduce packages/core/src/ui/tokens.ts a variables CSS. Fuente única: los valores no se tocan acá.
// Uso: npm run tokens -w @tuki/core   (escribe apps/web/src/app/tokens.css)
import { writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cssOklch } from '../src/ui/color';
import { claro, oscuro, paleta, espacio, radio, TOQUE_MIN, ANCHO_LECTURA, ANCHO_ESCRITORIO, PUNTO_ESCRITORIO } from '../src/ui/tokens';

const aguja = (s: string) => s.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase());
// Se escribe hex (sRGB): navegadores viejos de teléfonos económicos no entienden oklch() y una variable inválida deja el
// color vacío. El comentario lleva el valor OKLCH para trabajar la paleta con luminosidad perceptual.
const linea = (nombre: string, v: string) => `  --tuki-${nombre}: ${v}; /* ${cssOklch(v)} */`;
const lineasColores = (c: Record<string, string>) => Object.entries(c).map(([k, v]) => linea(aguja(k), v));

const css = `/* GENERADO desde packages/core/src/ui/tokens.ts. No editar a mano: npm run tokens -w @tuki/core */

:root {
${linea('paleta-marino', paleta.marino)}
${linea('paleta-amarillo', paleta.amarillo)}
${linea('paleta-papel', paleta.papel)}
${Object.entries(paleta).filter(([k]) => !['marino', 'amarillo', 'papel'].includes(k)).map(([k, v]) => linea(`paleta-${aguja(k)}`, v)).join('\n')}
${lineasColores(claro).join('\n')}
  --tuki-toque-min: ${TOQUE_MIN}px;
  --tuki-ancho-lectura: ${ANCHO_LECTURA}px;
  --tuki-ancho-escritorio: ${ANCHO_ESCRITORIO}px;
  --tuki-punto-escritorio: ${PUNTO_ESCRITORIO}px;
${Object.entries(espacio).map(([k, v]) => `  --tuki-espacio-${k}: ${v}px;`).join('\n')}
${Object.entries(radio).map(([k, v]) => `  --tuki-radio-${k}: ${v}px;`).join('\n')}
  color-scheme: light;
}

:root[data-tema='oscuro'] {
${lineasColores(oscuro).join('\n')}
  color-scheme: dark;
}

@media (prefers-color-scheme: dark) {
  :root:not([data-tema='claro']) {
${lineasColores(oscuro).map((l) => '  ' + l).join('\n')}
    color-scheme: dark;
  }
}
`;

const destino = resolve(dirname(fileURLToPath(import.meta.url)), '../../../apps/web/src/app/tokens.css');
writeFileSync(destino, css);
console.log('escrito', destino);
