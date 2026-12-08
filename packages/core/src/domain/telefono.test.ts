import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizarTelefono } from './telefono';

test('quita espacios, guiones y paréntesis y conserva el +', () => {
  assert.equal(normalizarTelefono('+54 9 3492 44-5555'), '+5493492445555');
  assert.equal(normalizarTelefono('(03492) 44 5555'), '03492445555');
});

test('rechaza lo que la base rechazaría', () => {
  assert.equal(normalizarTelefono('1234567'), null);
  assert.equal(normalizarTelefono('+54 9 3492 abc555'), null);
  assert.equal(normalizarTelefono('1'.repeat(16)), null);
  assert.equal(normalizarTelefono(''), null);
  assert.equal(normalizarTelefono(null), null);
});
