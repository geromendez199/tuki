import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BARRIOS_RAFAELA, buscarBarrios } from './barrios';

test('lista oficial: 38 barrios numerados más el Microcentro, sin repetidos', () => {
  assert.equal(BARRIOS_RAFAELA.length, 39);
  assert.equal(new Set(BARRIOS_RAFAELA).size, 39);
});

test('búsqueda sin acentos ni mayúsculas', () => {
  assert.deepEqual(buscarBarrios('guemes'), ['Martín Güemes']);
  assert.deepEqual(buscarBarrios('LUJAN'), ['Nuestra Señora de Luján']);
  assert.ok(buscarBarrios('villa').length >= 6);
  assert.equal(buscarBarrios('').length, 39);
  assert.deepEqual(buscarBarrios('fat', ['Fátima', 'Mora']), ['Fátima']);
});
