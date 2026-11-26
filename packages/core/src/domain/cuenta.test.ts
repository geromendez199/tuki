import { test } from 'node:test';
import assert from 'node:assert/strict';
import { celularValido, formularioCuenta } from './cuenta';

test('celular: acepta formatos comunes de Argentina (igual que el servidor)', () => {
  for (const t of ['3492 123456', '03492 15-123456', '+54 9 3492 123456', '11 1234 5678', '011 15 1234-5678']) assert.ok(celularValido(t), t);
  for (const t of ['123', '3492', '']) assert.ok(!celularValido(t), t);
});

const ok = { nombre: 'Ana', apellido: 'Pérez', telefono: '3492 123456', email: 'ana@ejemplo.com', clave: 'secreta123', acepta: true };

test('crear: sin errores con datos completos', () => {
  assert.deepEqual(formularioCuenta(ok, 'crear'), {});
});

test('crear: marca cada dato que falta', () => {
  const e = formularioCuenta({ nombre: '', apellido: 'P', telefono: '12', email: 'x', clave: 'corta', acepta: false }, 'crear');
  assert.deepEqual(Object.keys(e).sort(), ['acepta', 'apellido', 'clave', 'email', 'nombre', 'telefono']);
});

test('entrar pide email y contraseña; con enlace solo email', () => {
  assert.deepEqual(Object.keys(formularioCuenta({ ...ok, clave: '' }, 'entrar')), ['clave']);
  assert.deepEqual(formularioCuenta({ ...ok, clave: '' }, 'enlace'), {});
});
