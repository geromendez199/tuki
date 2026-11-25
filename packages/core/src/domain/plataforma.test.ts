import { test } from 'node:test';
import assert from 'node:assert/strict';
import { envioConRecargo, tarifaServicio, validarDespacho } from './plataforma';

const regla = { pct: 5, minimo: 50, maximo: 200 };
test('tarifa de servicio: porcentaje con mínimo y máximo', () => {
  assert.equal(tarifaServicio(100000, regla), 5000);
  assert.equal(tarifaServicio(20000, regla), 5000);
  assert.equal(tarifaServicio(1000000, regla), 20000);
  assert.equal(tarifaServicio(1000000, { pct: 5, minimo: 0, maximo: null }), 50000);
  assert.equal(tarifaServicio(100000, null), 0);
});
test('recargo sobre el envío', () => {
  assert.equal(envioConRecargo(20000, 1.5), 30000);
  assert.equal(envioConRecargo(20000, 1), 20000);
});
const ok = { max_concurrent_per_rider: '3', initial_radius_m: '1500', radius_step_m: '500', radius_expand_every_s: '30', max_radius_m: '5000', offer_timeout_s: '25', batching_max_orders: '2', batching_max_detour_m: '800', rejection_penalty_score: '5', rejection_cooldown_s: '120' };
test('despacho: valores válidos', () => assert.deepEqual(validarDespacho(ok), {}));
test('despacho: fuera de rango, vacío y radio máximo menor al inicial', () => {
  const e = validarDespacho({ ...ok, max_concurrent_per_rider: '99', offer_timeout_s: '', max_radius_m: '1000' });
  assert.ok(e.max_concurrent_per_rider && e.offer_timeout_s && e.max_radius_m);
});

import { barriosSinZona, recargoTotal } from './plataforma';
test('barrios sin zona y recargo total con tope', () => {
  assert.deepEqual(barriosSinZona([{ nombre: 'A', zona: null, activo: true }, { nombre: 'B', zona: 'z1', activo: true }]), ['A']);
  assert.equal(recargoTotal(1.5, 1.5), 2.25);
  assert.equal(recargoTotal(1, 1), 1);
  assert.equal(recargoTotal(3, 3), 5);
});
