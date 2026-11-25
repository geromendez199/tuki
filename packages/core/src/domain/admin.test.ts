import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tienePermiso, type PermisosAdmin } from './admin';

const soporte: PermisosAdmin = { rol: 'support_agent', todos: false, permisos: ['support.view', 'live.view'] };
const superAdmin: PermisosAdmin = { rol: 'super_admin', todos: true, permisos: [] };

test('sin permisos cargados no se muestra nada', () => {
  assert.equal(tienePermiso(null, null), false);
  assert.equal(tienePermiso(undefined, 'live.view'), false);
});
test('requerido null: cualquier integrante del equipo', () => {
  assert.equal(tienePermiso(soporte, null), true);
});
test('un rol solo ve lo que tiene asignado', () => {
  assert.equal(tienePermiso(soporte, 'support.view'), true);
  assert.equal(tienePermiso(soporte, 'finance.view'), false);
  assert.equal(tienePermiso(soporte, 'support'), false);
});
test('super_admin tiene todo', () => {
  assert.equal(tienePermiso(superAdmin, 'finance.settle'), true);
});
