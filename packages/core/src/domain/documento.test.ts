import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clasificarDocumento, dniArgentinoValido, letraControl, normalizarDocumento } from './documento';

test('normaliza mayúsculas, espacios, puntos y guiones', () => {
  assert.equal(normalizarDocumento(' x-1.234 567 l '), 'X1234567L');
});

test('letra de control del DNI español (12345678 → Z) y del NIE (X1234567 → L)', () => {
  assert.equal(letraControl('12345678'), 'Z');
  assert.equal(clasificarDocumento('12345678Z')?.tipo, 'dni_es');
  assert.equal(clasificarDocumento('X1234567L')?.tipo, 'nie');
});

test('rechaza letra de control incorrecta', () => {
  assert.equal(clasificarDocumento('12345678A'), null);
  assert.equal(clasificarDocumento('X1234567A'), null);
});

test('DNI argentino de 7 u 8 dígitos', () => {
  assert.equal(clasificarDocumento('1234567')?.tipo, 'dni_ar');
  assert.equal(clasificarDocumento('12345678')?.tipo, 'dni_ar');
  assert.equal(clasificarDocumento('123456'), null);
});

test('un NIE nunca se convierte en DNI argentino por quitarle letras', () => {
  assert.equal(dniArgentinoValido('X1234567L'), null);
  assert.equal(dniArgentinoValido('12.345.678'), '12345678');
  assert.equal(dniArgentinoValido('12345678Z'), null);
});
