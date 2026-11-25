import { test } from 'node:test';
import assert from 'node:assert/strict';
import { aPesosEnteros, diaCorto, frasesAlertas, hoyRafaela, rangoPreset, sumarDias, textoRango, variacion } from './comercio';

test('hoy en Rafaela respeta UTC-3 en el cambio de día', () => {
  assert.equal(hoyRafaela(new Date('2026-11-25T02:30:00Z')), '2026-11-24'); // 23:30 del 24
  assert.equal(hoyRafaela(new Date('2026-11-25T03:00:00Z')), '2026-11-25');
});

test('rangos terminan hoy e incluyen hoy', () => {
  const ahora = new Date('2026-11-25T15:00:00Z');
  assert.deepEqual(rangoPreset('hoy', ahora), { desde: '2026-11-25', hasta: '2026-11-25' });
  assert.deepEqual(rangoPreset('7', ahora), { desde: '2026-11-19', hasta: '2026-11-25' });
  assert.equal(sumarDias('2026-03-01', -1), '2026-02-28');
  assert.equal(sumarDias('2026-12-31', 1), '2027-01-01');
});

test('textos de fecha', () => {
  assert.equal(diaCorto('2026-11-05'), '05/11');
  assert.equal(textoRango('2026-11-19', '2026-11-25'), '19/11 al 25/11');
  assert.equal(textoRango('2026-11-25', '2026-11-25'), '25/11');
});

test('variación vs. período anterior: sin base no inventa porcentaje', () => {
  assert.deepEqual(variacion(120, 100), { sentido: 'sube', pct: 20, texto: '+20 % vs. antes' });
  assert.equal(variacion(50, 100).sentido, 'baja');
  assert.equal(variacion(50, 100).texto, '−50 % vs. antes');
  assert.deepEqual(variacion(5, 0), { sentido: 'sin_base', pct: null, texto: 'Sin base para comparar' });
  assert.equal(variacion(0, 0).sentido, 'igual');
  assert.equal(variacion(100, 100).sentido, 'igual');
});

test('variación nombra contra qué se compara', () => {
  assert.equal(variacion(120, 100, 'ayer').texto, '+20 % vs. ayer');
  assert.equal(variacion(5, 0, 'ayer').texto, 'Sin base para comparar');
  assert.equal(variacion(1, 1, 'ayer').texto, 'Igual que ayer');
  assert.equal(aPesosEnteros(3066667), 3066700);
});

test('alertas: solo aparece lo que hay que atender', () => {
  assert.deepEqual(frasesAlertas({ cancelados_hoy: 3, activos: 2, sin_aceptar: 0, con_demora: 0, reclamos_abiertos: 0 }), []);
  const f = frasesAlertas({ cancelados_hoy: 0, activos: 4, sin_aceptar: 1, con_demora: 2, reclamos_abiertos: 1 });
  assert.equal(f.length, 3);
  assert.equal(f[0].tono, 'error');
  assert.match(f[0].texto, /1 pedido espera/);
  assert.match(f[1].texto, /2 pedidos van/);
});
