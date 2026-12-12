import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { aOklch, contrasteApca, contrasteWcag, cssOklch, deOklch, sobre } from './color';
import { claro, oscuro, paleta, type Colores } from './tokens';

// Pares reales de la interfaz: texto (o borde) sobre el fondo donde se dibuja. Umbrales: WCAG 2.2 AA y APCA (skill oklch).
type Tipo = 'texto' | 'ui';
const PARES: Array<[keyof Colores, keyof Colores, Tipo]> = [
  ['texto', 'fondo', 'texto'], ['texto', 'superficie', 'texto'], ['texto', 'superficieHundida', 'texto'],
  ['texto2', 'fondo', 'texto'], ['texto2', 'superficie', 'texto'], ['texto2', 'superficieHundida', 'texto'],
  ['texto2', 'marcaSuave', 'texto'], ['texto2', 'okSuave', 'texto'],
  ['texto3', 'fondo', 'texto'], ['texto3', 'superficie', 'texto'], ['texto3', 'superficieHundida', 'texto'],
  ['marca', 'fondo', 'texto'], ['marca', 'superficie', 'texto'], ['marca', 'marcaSuave', 'texto'],
  ['sobreMarca', 'marca', 'texto'], ['sobreBloque', 'bloque', 'texto'], ['sobreBloque2', 'bloque', 'texto'], ['bloqueAcento', 'bloque', 'texto'], ['sobreMarcaSuave', 'marcaSuave', 'texto'],
  ['sobreAcento', 'acento', 'texto'], ['texto', 'resaltado', 'texto'],
  ['ok', 'okSuave', 'texto'], ['ok', 'fondo', 'texto'], ['alerta', 'alertaSuave', 'texto'], ['alerta', 'fondo', 'texto'],
  ['error', 'errorSuave', 'texto'], ['error', 'fondo', 'texto'], ['error', 'superficie', 'texto'],
  ['controlBorde', 'fondo', 'ui'], ['controlBorde', 'superficie', 'ui'], ['foco', 'fondo', 'ui'], ['foco', 'superficie', 'ui'],
];

for (const [nombre, tema] of [['claro', claro], ['oscuro', oscuro]] as const) {
  describe(`contraste del tema ${nombre}`, () => {
    for (const [frente, fondo, tipo] of PARES) {
      it(`${frente} sobre ${fondo}`, () => {
        const bg = tema[fondo].startsWith('rgba') ? sobre(tema[fondo], tema.fondo) : tema[fondo];
        const wcag = contrasteWcag(tema[frente], bg);
        const apca = Math.abs(contrasteApca(tema[frente], bg));
        assert.ok(wcag >= (tipo === 'ui' ? 3 : 4.5), `WCAG ${wcag.toFixed(2)}`);
        assert.ok(apca >= (tipo === 'ui' ? 30 : 60), `APCA ${apca.toFixed(1)}`);
      });
    }
  });
}

describe('conversión OKLCH', () => {
  it('los colores de marca van y vuelven sin cambiar', () => {
    assert.equal(deOklch(aOklch(paleta.marino)), paleta.marino);
    assert.equal(deOklch(aOklch(paleta.amarillo)), paleta.amarillo);
  });
  it('formatea con barra para la transparencia', () => {
    assert.equal(cssOklch('#FFFFFF'), 'oklch(1 0 0)');
    assert.match(cssOklch('rgba(0, 0, 0, 0.6)'), /^oklch\(0 0 0 \/ 0\.6\)$/);
  });
  it('contraste de referencia: negro sobre blanco', () => {
    assert.equal(Math.round(contrasteWcag('#000000', '#FFFFFF')), 21);
    assert.ok(Math.abs(contrasteApca('#000000', '#FFFFFF')) > 100);
  });
});
