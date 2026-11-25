import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cantidadEncargados, esUnicoEncargado, nombreMiembro, puedeGestionar, venceTexto, type MiembroEquipo } from './equipo';

const m = (rol: 'encargado' | 'staff', es_yo = false, email: string | null = 'a@b.com'): MiembroEquipo => ({ usuario: Math.random().toString(), rol, desde: '2026-11-25', email, es_yo });

test('quién puede gestionar el local', () => {
  const roles = { operador: false, locales: [{ id: 'l1', rol: 'encargado' }, { id: 'l2', rol: 'staff' }, { id: 'l3' }] };
  assert.equal(puedeGestionar(roles, 'l1'), true);
  assert.equal(puedeGestionar(roles, 'l2'), false);
  assert.equal(puedeGestionar(roles, 'l3'), false); // sin rol conocido: no se asume permiso
  assert.equal(puedeGestionar(roles, 'otro'), false);
  assert.equal(puedeGestionar({ operador: true, locales: [] }, 'l1'), true);
  assert.equal(puedeGestionar(undefined, 'l1'), false);
  assert.equal(puedeGestionar(roles, null), false);
});

test('el único encargado no puede bajar de rol ni irse', () => {
  const unico = m('encargado'); const staff = m('staff');
  assert.equal(esUnicoEncargado([unico, staff], unico), true);
  assert.equal(esUnicoEncargado([unico, m('encargado'), staff], unico), false);
  assert.equal(esUnicoEncargado([unico, staff], staff), false);
  assert.equal(cantidadEncargados([unico, staff]), 1);
});

test('nombre y vencimiento', () => {
  assert.equal(nombreMiembro({ email: 'ana@mail.com', es_yo: true }), 'ana@mail.com (vos)');
  assert.equal(nombreMiembro({ email: null, es_yo: false }), 'Cuenta sin email');
  const ahora = new Date('2026-11-25T12:00:00Z');
  assert.equal(venceTexto('2026-12-02T12:00:00Z', ahora), 'Vence en 7 días');
  assert.equal(venceTexto('2026-11-26T08:00:00Z', ahora), 'Vence hoy o mañana');
});
