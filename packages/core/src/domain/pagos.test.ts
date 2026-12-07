import assert from 'node:assert/strict';
import { test } from 'node:test';
import { centavosDesdeMonto, estadoPagoDesdeMercadoPago } from './pagos';

test('estados de Mercado Pago', () => {
  assert.equal(estadoPagoDesdeMercadoPago('approved'), 'aprobado');
  assert.equal(estadoPagoDesdeMercadoPago('rejected'), 'rechazado');
  assert.equal(estadoPagoDesdeMercadoPago('cancelled'), 'rechazado');
  assert.equal(estadoPagoDesdeMercadoPago('refunded'), 'reembolsado');
  assert.equal(estadoPagoDesdeMercadoPago('in_process'), 'pendiente');
  assert.equal(estadoPagoDesdeMercadoPago(undefined), 'pendiente');
});

test('monto a centavos sin errores de coma flotante', () => {
  assert.equal(centavosDesdeMonto(1500), 150000);
  assert.equal(centavosDesdeMonto(10.1), 1010);
  assert.equal(centavosDesdeMonto(0.29), 29);
  assert.equal(centavosDesdeMonto(-1), null);
  assert.equal(centavosDesdeMonto('10'), null);
  assert.equal(centavosDesdeMonto(NaN), null);
});
