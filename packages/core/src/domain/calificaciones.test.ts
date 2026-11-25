import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calificacionValida, pedidoParaCalificar, puedeEnviarCalificacion, textoPromedio } from './calificaciones';
import type { Pedido } from './types';

const ped = (id: string, estado: string, actualizadoEn: string) => ({ id, estado, actualizadoEn }) as unknown as Pedido;

test('estrellas válidas son enteros de 1 a 5', () => {
  assert.equal(calificacionValida(5), true);
  assert.equal(calificacionValida(0), false);
  assert.equal(calificacionValida(3.5), false);
  assert.equal(calificacionValida(null), false);
});

test('el envío requiere comercio calificado; el repartidor es opcional', () => {
  assert.equal(puedeEnviarCalificacion(4, null, ''), true);
  assert.equal(puedeEnviarCalificacion(null, 5, ''), false);
  assert.equal(puedeEnviarCalificacion(4, 7, ''), false);
  assert.equal(puedeEnviarCalificacion(4, 5, 'x'.repeat(501)), false);
});

test('se pide calificar el último pedido cerrado de los últimos 7 días que no se calificó', () => {
  const ahora = new Date('2026-11-25T12:00:00Z');
  const pedidos = [ped('A', 'entregado', '2026-11-24T20:00:00Z'), ped('B', 'retirado', '2026-11-23T20:00:00Z'), ped('C', 'cancelado', '2026-11-25T10:00:00Z'), ped('D', 'entregado', '2026-11-01T20:00:00Z'), ped('E', 'en_camino', '2026-11-25T11:00:00Z')];
  assert.equal(pedidoParaCalificar(pedidos, [], ahora)?.id, 'A');
  assert.equal(pedidoParaCalificar(pedidos, [{ pedido: 'A', comercio: 5, repartidor: null }], ahora)?.id, 'B');
  assert.equal(pedidoParaCalificar(pedidos, [{ pedido: 'A', comercio: 5, repartidor: null }, { pedido: 'B', comercio: 4, repartidor: null }], ahora), null);
});

test('texto del promedio en es-AR', () => {
  assert.equal(textoPromedio(4.3), '4,3 de 5');
  assert.equal(textoPromedio(null), 'Sin calificaciones');
});
