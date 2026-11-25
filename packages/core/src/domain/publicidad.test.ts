import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tasaClics, validarAnuncio, type DatosAnuncio } from './publicidad';

const base: DatosAnuncio = { tipo: 'home_banner', titulo: 'Verano en Tuki', comercio: '', imagen: 'https://ejemplo.com/b.jpg', prioridad: '50', desde: '2026-12-01', hasta: '2026-12-31' };
test('anuncio válido', () => assert.deepEqual(validarAnuncio(base), {}));
test('banner pide imagen https; destacado pide comercio', () => {
  assert.ok(validarAnuncio({ ...base, imagen: 'http://x.com/a.jpg' }).imagen);
  assert.equal(validarAnuncio({ ...base, tipo: 'featured_merchant', imagen: '', comercio: 'l1' }).imagen, undefined);
  assert.ok(validarAnuncio({ ...base, tipo: 'featured_merchant', comercio: '' }).comercio);
});
test('prioridad y fechas', () => {
  assert.ok(validarAnuncio({ ...base, prioridad: '101' }).prioridad);
  assert.ok(validarAnuncio({ ...base, hasta: '2026-11-01' }).hasta);
});
test('tasa de clics', () => {
  assert.equal(tasaClics({ impresiones: 200, clics: 7 }), 3.5);
  assert.equal(tasaClics({ impresiones: 0, clics: 0 }), null);
});
