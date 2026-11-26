import { test } from 'node:test';
import assert from 'node:assert/strict';
import { conMenu, localesConProductos, ordenarTalles, precioDeLinea } from './menuLocal';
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

test('ordenarTalles: números de menor a mayor, después letras', () => {
  assert.deepEqual(ordenarTalles(['32', '30', '31', '34', '33']), ['30', '31', '32', '33', '34']);
  assert.deepEqual(ordenarTalles(['XL', 'SM', 'LA', 'ME', 'XXL', 'XS']), ['XS', 'SM', 'ME', 'LA', 'XL', 'XXL']);
  assert.deepEqual(ordenarTalles(['39.5', '39', '40']), ['39', '39.5', '40']);
  assert.deepEqual(ordenarTalles(['12A', '8A', '10A']), ['8A', '10A', '12A']);
  assert.deepEqual(ordenarTalles(['35/38', '31/34']), ['31/34', '35/38']);
});

test('precioDeLinea usa el precio del talle y si no, el general', () => {
  const it = { precio: 100, preciosTalle: { '40': 150 } };
  assert.equal(precioDeLinea(it, '40'), 150);
  assert.equal(precioDeLinea(it, '41'), 100);
  assert.equal(precioDeLinea(it), 100);
});
