import { test } from 'node:test';
import assert from 'node:assert/strict';
import { guardadaIgual, mismaDireccion, paraCarrito, predeterminada, validarDireccion, type DireccionGuardada } from './direcciones';

const casa: DireccionGuardada = { id: '1', etiqueta: 'Casa', barrio: 'Microcentro', direccion: 'Bv. Lehmann 609', referencia: 'Timbre 2', predeterminada: true };

test('validación de una dirección nueva', () => {
  assert.deepEqual(validarDireccion({ etiqueta: 'Casa', barrio: 'Centro', direccion: 'Calle 1234', referencia: '' }), {});
  const e = validarDireccion({ etiqueta: ' ', barrio: '', direccion: 'abc', referencia: 'x'.repeat(121) });
  assert.ok(e.etiqueta && e.barrio && e.direccion && e.referencia);
  assert.ok(validarDireccion({ etiqueta: 'a'.repeat(31), barrio: 'Centro', direccion: 'Calle 1234', referencia: '' }).etiqueta);
});

test('misma dirección ignora mayúsculas, tildes y espacios', () => {
  assert.equal(mismaDireccion({ direccion: 'bv.  LEHMANN 609', barrio: 'microcentro' }, casa), true);
  assert.equal(mismaDireccion({ direccion: 'Bv. Lehmann 610', barrio: 'Microcentro' }, casa), false);
  assert.equal(guardadaIgual([casa], 'Bv. Lehmann 609', 'Microcentro')?.id, '1');
  assert.equal(guardadaIgual([casa], 'Otra 123', 'Microcentro'), null);
});

test('predeterminada y volcado al carrito', () => {
  assert.equal(predeterminada([casa])?.id, '1');
  assert.equal(predeterminada([{ ...casa, predeterminada: false }]), null);
  assert.deepEqual(paraCarrito({ ...casa, referencia: null }), { barrio: 'Microcentro', direccion: 'Bv. Lehmann 609', referencia: '' });
});
