import { test } from 'node:test';
import assert from 'node:assert/strict';
import { accionesCaso, duracionLegible, minutosEntre } from './soporte';
import type { PermisosAdmin } from './admin';

const soporte: PermisosAdmin = { rol: 'support_agent', todos: false, permisos: ['support.view', 'support.resolve', 'support.compensate'] };
const lector: PermisosAdmin = { rol: 'ops_manager', todos: false, permisos: ['support.view'] };
const superA: PermisosAdmin = { rol: 'super_admin', todos: true, permisos: [] };

test('acciones por estado y permiso', () => {
  assert.deepEqual(accionesCaso('abierto', soporte), ['tomar']);
  assert.deepEqual(accionesCaso('en_atencion', superA), ['aplicar']);
  assert.deepEqual(accionesCaso('reposicion_prometida', soporte), ['confirmar']);
  assert.deepEqual(accionesCaso('reintegro_solicitado', soporte), ['reintegro']);
  assert.deepEqual(accionesCaso('resuelto', superA), []);
  assert.deepEqual(accionesCaso('abierto', lector), []);
  assert.deepEqual(accionesCaso('reintegro_solicitado', lector), []);
  assert.deepEqual(accionesCaso('abierto', null), []);
});
test('duraciones legibles', () => {
  assert.equal(duracionLegible(0), '0 min');
  assert.equal(duracionLegible(35), '35 min');
  assert.equal(duracionLegible(60), '1 h');
  assert.equal(duracionLegible(130), '2 h 10 min');
  assert.equal(duracionLegible(3000), '2 d 2 h');
  assert.equal(duracionLegible(-5), '0 min');
});
test('minutos entre instantes', () => {
  assert.equal(minutosEntre('2026-11-25T10:00:00Z', '2026-11-25T10:30:00Z'), 30);
});
