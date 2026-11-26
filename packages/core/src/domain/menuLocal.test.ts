import { test } from 'node:test';
import assert from 'node:assert/strict';
import { conMenu, localesConProductos } from './menuLocal';
import type { Local, MenuItem } from './types';

const local = (id: string): Local => ({ id, nombre: id, rubro: 'x', barrio: 'x', referencia: '', ficticio: false, horario: [], barriosEnvio: [], envio: 0, demora: { min: 1, max: 2 }, puntoRetiro: '', menu: [], fuente: '', verificadoEl: '2026-01-01' });
const item = (id: string, localId: string): MenuItem => ({ id, localId, nombre: id, descripcion: '', precio: 100, vegetariano: false, porciones: 1, disponible: true });

test('conMenu deja solo los productos del local', () => {
  const r = conMenu(local('a'), [item('1', 'a'), item('2', 'b')]);
  assert.deepEqual(r.menu.map((m) => m.id), ['1']);
});

test('localesConProductos reparte productos por local y deja vacíos los demás', () => {
  const r = localesConProductos([local('a'), local('b'), local('c')], [item('1', 'a'), item('2', 'a'), item('3', 'c')]);
  assert.deepEqual(r.map((l) => l.menu.length), [2, 0, 1]);
});
