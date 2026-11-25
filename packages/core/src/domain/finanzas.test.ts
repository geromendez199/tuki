import { test } from 'node:test';
import assert from 'node:assert/strict';
import { csvLiquidacion, fechaAR, fechaValida, parsearMonto, periodoDe } from './finanzas';

test('fechaAR usa el día de Argentina (UTC-3)', () => {
  assert.equal(fechaAR(new Date('2026-11-25T02:30:00Z')), '2026-11-24');
  assert.equal(fechaAR(new Date('2026-11-25T12:00:00Z')), '2026-11-25');
});
test('periodos: hoy, 7 y 30 días', () => {
  const ahora = new Date('2026-11-25T15:00:00Z');
  assert.deepEqual(periodoDe('hoy', ahora), { desde: '2026-11-25', hasta: '2026-11-25' });
  assert.deepEqual(periodoDe('7d', ahora), { desde: '2026-11-19', hasta: '2026-11-25' });
  assert.deepEqual(periodoDe('30d', ahora), { desde: '2026-10-27', hasta: '2026-11-25' });
});
test('parsearMonto entiende formato argentino y rechaza lo raro', () => {
  assert.equal(parsearMonto('1.234,50'), 1234.5);
  assert.equal(parsearMonto('$ 500'), 500);
  assert.equal(parsearMonto('-20,5'), -20.5);
  assert.equal(parsearMonto('12.5'), 12.5);
  assert.equal(parsearMonto('abc'), null);
  assert.equal(parsearMonto('1,234,5'), null);
  assert.equal(parsearMonto(''), null);
});
test('fechaValida', () => {
  assert.equal(fechaValida('2026-11-25'), true);
  assert.equal(fechaValida('25/11/2026'), false);
  assert.equal(fechaValida('2026-13-45'), false);
});
test('csv: separador ;, coma decimal, comillas escapadas y BOM', () => {
  const csv = csvLiquidacion([{ id: 'a', nombre: 'El "Gaucho"; Bar', pedidos: 3, neto: 1234.5, razon_social: null, cuit: '20416019615', cbu: null, alias: 'gaucho.bar' }]);
  assert.ok(csv.startsWith('﻿Comercio;'));
  assert.ok(csv.includes('"El ""Gaucho""; Bar";;20416019615;;gaucho.bar;3;1234,50'));
});

import { cuitValido, formatearCuit } from './finanzas';
test('CUIT: dígito verificador, con o sin guiones', () => {
  assert.equal(cuitValido('20416019615'), true);
  assert.equal(cuitValido('20-41601961-5'), true);
  assert.equal(cuitValido('20416019616'), false);
  assert.equal(cuitValido('2041601961'), false);
  assert.equal(cuitValido(''), false);
  assert.equal(formatearCuit('20416019615'), '20-41601961-5');
  assert.equal(formatearCuit('123'), '123');
});
