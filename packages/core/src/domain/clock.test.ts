import { test } from 'node:test';
import assert from 'node:assert/strict';
import { proximaApertura } from './clock';

test('la próxima apertura a medianoche se escribe 00:00, no 0:00', () => {
  // Lunes 23:00 en Rafaela (UTC-3) = martes 02:00 UTC. El local abre martes a las 00:00.
  const ahora = new Date('2026-11-24T02:00:00Z');
  assert.equal(proximaApertura([{ dias: [2], desde: '00:00', hasta: '06:00' }], ahora), 'mañana a las 00:00');
});

test('la próxima apertura de tarde mantiene el formato HH:MM', () => {
  const ahora = new Date('2026-11-24T02:00:00Z');
  assert.equal(proximaApertura([{ dias: [2], desde: '09:30', hasta: '18:00' }], ahora), 'mañana a las 09:30');
});
