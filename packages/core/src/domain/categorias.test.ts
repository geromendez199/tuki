import { test } from 'node:test';
import assert from 'node:assert/strict';
import { jerarquiaCategorias, perteneceA } from './categorias';

const cats = ['Dermocosmética › Facial › Limpieza', 'Dermocosmética › Facial › Hidratación', 'Dermocosmética › Corporal', 'Farmacia', 'Dermocosmética', 'Farmacia › Óptica'];

test('jerarquía: principales con sus subcategorías directas, sin repetir', () => {
  const j = jerarquiaCategorias(cats);
  assert.deepEqual(j.map((x) => x.nombre), ['Dermocosmética', 'Farmacia']);
  assert.deepEqual(j[0].hijos.map((h) => h.nombre), ['Facial', 'Corporal']);
  assert.equal(j[0].hijos[0].ruta, 'Dermocosmética › Facial');
  assert.deepEqual(j[1].hijos.map((h) => h.nombre), ['Óptica']);
});

test('selección de nivel 1 incluye todo lo de abajo; selección de nivel 2 solo su rama', () => {
  assert.equal(perteneceA('Dermocosmética › Facial › Limpieza', 'Dermocosmética'), true);
  assert.equal(perteneceA('Dermocosmética › Facial › Limpieza', 'Dermocosmética › Facial'), true);
  assert.equal(perteneceA('Dermocosmética › Corporal', 'Dermocosmética › Facial'), false);
  assert.equal(perteneceA('Dermocosmética', 'Dermocosmética › Facial'), false);
  assert.equal(perteneceA('Farmacia', 'Dermocosmética'), false);
  assert.equal(perteneceA(null, 'Farmacia'), false);
  assert.equal(perteneceA('Cualquiera', null), true);
});
