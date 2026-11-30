import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fechaNacimiento, iniciales, mascaraFecha, textoFecha } from './cuenta';

const hoy = new Date(Date.UTC(2026, 10, 30));

test('fecha de nacimiento: válida, vacía e inválida', () => {
  assert.equal(fechaNacimiento('7/3/1995', hoy), '1995-03-07');
  assert.equal(fechaNacimiento('', hoy), null);
  assert.equal(fechaNacimiento('31/02/1990', hoy), 'invalida');
  assert.equal(fechaNacimiento('1990-01-01', hoy), 'invalida');
  assert.equal(fechaNacimiento('01/01/2020', hoy), 'invalida'); // menos de 13 años
  assert.equal(fechaNacimiento('30/11/2013', hoy), '2013-11-30'); // cumple 13 hoy
  assert.equal(fechaNacimiento('01/12/2013', hoy), 'invalida');
});

test('fecha: texto y máscara', () => {
  assert.equal(textoFecha('1995-03-07'), '07/03/1995');
  assert.equal(textoFecha(null), '');
  assert.equal(mascaraFecha('07031995'), '07/03/1995');
  assert.equal(mascaraFecha('07/0'), '07/0');
  assert.equal(mascaraFecha('0703199512'), '07/03/1995');
});

test('iniciales', () => {
  assert.equal(iniciales('gero', 'méndez'), 'GM');
  assert.equal(iniciales('', null), '');
});
