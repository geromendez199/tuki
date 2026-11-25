import { test } from 'node:test';
import assert from 'node:assert/strict';
import { candidatosReasignacion, centroDe, contarPorEstado, CENTRO_RAFAELA, type LiveFlota, type LivePedido } from './live';

const f = (id: string, disponible: boolean, activas: number): LiveFlota => ({ id, nombre: id, vehiculo: 'moto', disponible, activas });
const p = (estado: string): LivePedido => ({ id: estado, estado, entrega: 'envio', barrio: 'x', local_id: 'l', local_nombre: 'L', lat: null, lng: null, cliente_lat: null, cliente_lng: null, repartidor_id: null, desde: '', total_centavos: 0 });

test('candidatos: excluye al actual y a quien ya tiene 3, disponibles primero', () => {
  const r = candidatosReasignacion([f('a', false, 0), f('b', true, 2), f('c', true, 3), f('d', true, 0)], 'd');
  assert.deepEqual(r.map((x) => x.id), ['b', 'a']);
});
test('conteo por estado incluye ceros', () => {
  const c = contarPorEstado([p('preparacion'), p('preparacion'), p('en_camino')]);
  assert.equal(c.preparacion, 2);
  assert.equal(c.confirmado, 0);
  assert.equal(c.en_camino, 1);
});
test('centro: Rafaela sin puntos, promedio con puntos', () => {
  assert.deepEqual(centroDe([]), CENTRO_RAFAELA);
  assert.deepEqual(centroDe([[0, 0], [2, 4]]), [1, 2]);
});

import { cancelacionValida } from './live';
test('cancelación: exige motivo y responsable; "otro" exige nota', () => {
  assert.equal(cancelacionValida(null, 'rider', ''), false);
  assert.equal(cancelacionValida('no_rider', null, ''), false);
  assert.equal(cancelacionValida('no_rider', 'platform', ''), true);
  assert.equal(cancelacionValida('other', 'platform', '  '), false);
  assert.equal(cancelacionValida('other', 'platform', 'Se rompió la moto'), true);
});
