import { test } from 'node:test';
import assert from 'node:assert/strict';
import { avisoCobro, csvPedidos, netoCentavos, textoSaldo } from './comercioFinanzas';

test('neto = ventas − descuentos propios − comisión', () => {
  assert.equal(netoCentavos(1260000, 0, 37800), 1222200);
  assert.equal(netoCentavos(1000000, 100000, 27000), 873000);
});

test('el saldo se explica según su signo', () => {
  assert.equal(textoSaldo(5000).titulo, 'Tuki te debe');
  assert.equal(textoSaldo(-37800).titulo, 'Le debés a Tuki');
  assert.equal(textoSaldo(0).titulo, 'Estás al día');
});

test('qué falta para cobrar', () => {
  assert.match(avisoCobro({ estado_alta: 'sin_datos', cuenta_cargada: false })!, /datos fiscales/);
  assert.match(avisoCobro({ estado_alta: 'pending_review', cuenta_cargada: true })!, /revisando/);
  assert.match(avisoCobro({ estado_alta: 'approved', cuenta_cargada: false })!, /cuenta bancaria/);
  assert.equal(avisoCobro({ estado_alta: 'approved', cuenta_cargada: true }), null);
});

test('CSV con coma decimal, separador ; y BOM para Excel', () => {
  const csv = csvPedidos([{ pedido: 'PED-000021', fecha: '2026-11-25T18:00:00Z', venta_centavos: 1260000, descuento_centavos: 0, comision_centavos: 37800, cobrado_en_local_centavos: 1260000, liquidado: false }], () => '25/11');
  const lineas = csv.replace('﻿', '').trim().split('\r\n');
  assert.equal(csv.charCodeAt(0), 0xfeff);
  assert.equal(lineas[0], 'Pedido;Fecha;Ventas;Descuentos propios;Comisión Tuki;Neto;Cobrado en el local;Liquidado');
  assert.equal(lineas[1], 'PED-000021;25/11;12600,00;0,00;378,00;12222,00;12600,00;No');
});
