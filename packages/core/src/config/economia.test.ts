import { test } from 'node:test';
import assert from 'node:assert/strict';
import { alertaAdministrativa, nivelOperativo, RESTRICCIONES } from './economia';
import { flagActiva } from './flags';

test('niveles según umbrales 75/85/90', () => {
  assert.equal(nivelOperativo(0), 'NORMAL');
  assert.equal(nivelOperativo(74.9), 'NORMAL');
  assert.equal(nivelOperativo(75), 'ECO');
  assert.equal(nivelOperativo(85), 'CONSERVATION');
  assert.equal(nivelOperativo(90), 'CAPACITY_LIMIT');
  assert.equal(nivelOperativo(120), 'CAPACITY_LIMIT');
});

test('alerta administrativa desde 60%', () => {
  assert.equal(alertaAdministrativa(59), false);
  assert.equal(alertaAdministrativa(60), true);
});

test('los pedidos y pagos nunca se recortan', () => {
  for (const nivel of Object.keys(RESTRICCIONES) as (keyof typeof RESTRICCIONES)[]) {
    const { recortes, protegido } = RESTRICCIONES[nivel];
    if (nivel !== 'NORMAL') assert.ok(protegido.includes('pagos'), nivel);
    for (const r of recortes) assert.ok(!/pedidos activos|pagos|seguridad|soporte/.test(r), `${nivel}: ${r}`);
  }
});

test('integraciones con dependencia externa están apagadas', () => {
  assert.equal(flagActiva('pagos_mercadopago'), false);
  assert.equal(flagActiva('gps_repartidor'), false);
  assert.equal(flagActiva('pedidos_vecino'), true);
});
