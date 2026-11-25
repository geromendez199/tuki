import { test } from 'node:test';
import assert from 'node:assert/strict';
import { aplicablesEn, condicionesTexto, descuentoTexto, vigenciaTexto, type CuponDisponible } from './cupones';

const base: CuponDisponible = { codigo: 'X', nombre: 'X', tipo: 'percent', valor: 10, minimo: 0, solo_nuevos: false, hasta: '2026-12-05T00:00:00Z', dias: null, hora_desde: null, hora_hasta: null, personal: false, vale_ahora: true, comercios: [] };

test('texto del descuento por tipo', () => {
  assert.equal(descuentoTexto(base), '10 % de descuento');
  assert.equal(descuentoTexto({ tipo: 'fixed', valor: 1500 }), '$1.500 de descuento');
  assert.equal(descuentoTexto({ tipo: 'free_delivery', valor: 0 }), 'Envío gratis');
});

test('condiciones en frases cortas, solo las que existen', () => {
  assert.deepEqual(condicionesTexto(base), []);
  assert.deepEqual(condicionesTexto({ ...base, minimo: 5000, solo_nuevos: true, dias: [5, 1], hora_desde: '18:00', hora_hasta: '23:00', comercios: [{ id: 'a', nombre: 'El Yagua' }] }),
    ['Compra mínima de $5.000', 'Solo para tu primer pedido', 'Vale lunes, viernes', 'De 18:00 a 23:00 hs', 'En El Yagua']);
  assert.deepEqual(condicionesTexto({ ...base, dias: [0, 1, 2, 3, 4, 5, 6] }), []);
});

test('vigencia', () => {
  const ahora = new Date('2026-12-01T12:00:00Z');
  assert.equal(vigenciaTexto('2026-12-05T00:00:00Z', ahora), 'Vence en 4 días');
  assert.equal(vigenciaTexto('2026-12-02T00:00:00Z', ahora), 'Vence mañana');
  assert.equal(vigenciaTexto('2026-12-01T15:00:00Z', ahora), 'Vence mañana');
  assert.equal(vigenciaTexto('2026-12-01T10:00:00Z', ahora), 'Vence hoy');
});

test('aplicables en un local: vigentes ahora y del comercio', () => {
  const lista = [base, { ...base, codigo: 'A', comercios: [{ id: 'yagua', nombre: 'Y' }] }, { ...base, codigo: 'B', comercios: [{ id: 'otro', nombre: 'O' }] }, { ...base, codigo: 'C', vale_ahora: false }];
  assert.deepEqual(aplicablesEn(lista, 'yagua').map((c) => c.codigo), ['X', 'A']);
});
