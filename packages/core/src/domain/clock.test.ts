import { test } from 'node:test';
import assert from 'node:assert/strict';
import { aHorario, aMinutos, formatHora, formatRelativo, hoyRafaela, sumarDias } from './clock';

test('la medianoche se escribe 00:00 y el fin de día, 24:00', () => {
  // 03:00 UTC = 00:00 en Rafaela (UTC-3).
  assert.equal(formatHora(new Date('2026-11-24T03:00:00Z')), '00:00');
  assert.equal(aHorario(0), '00:00');
  assert.equal(aHorario(1440), '24:00');
  assert.equal(aMinutos('24:00'), 1440);
});

test('la hora se lee en Rafaela aunque el dispositivo esté en otra zona', () => {
  // 21:40 en Rafaela = 00:40 UTC del día siguiente.
  assert.equal(formatHora(new Date('2026-11-28T00:40:00Z')), '21:40');
});

test('formatRelativo distingue hoy, ayer y fechas anteriores', () => {
  const ahora = new Date('2026-11-28T15:00:00Z'); // 12:00 en Rafaela
  assert.equal(formatRelativo(new Date('2026-11-28T13:05:00Z'), ahora), 'Hoy 10:05');
  assert.equal(formatRelativo(new Date('2026-11-27T13:05:00Z'), ahora), 'Ayer 10:05');
  assert.equal(formatRelativo(new Date('2026-11-20T13:05:00Z'), ahora), 'vie 20/11 · 10:05');
});

test('hoyRafaela usa el día local aunque en UTC ya sea el siguiente', () => {
  // 23:30 del 27 en Rafaela = 02:30 UTC del 28.
  assert.equal(hoyRafaela(new Date('2026-11-28T02:30:00Z')), '2026-11-27');
});

test('sumarDias cruza fin de mes sin depender de la zona horaria', () => {
  assert.equal(sumarDias('2026-11-28', 3), '2026-12-01');
  assert.equal(sumarDias('2026-12-31', 1), '2027-01-01');
});
