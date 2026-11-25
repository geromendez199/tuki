import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lineasParaRepetir, pedidosParaRepetir, textoHace } from './repetir';

test('repetir pedido conserva lo disponible y avisa lo que falta', () => {
  const r = lineasParaRepetir(
    [
      { itemId: 'a', nombre: 'Pizza', cantidad: 2 },
      { itemId: 'b', nombre: 'Empanada', cantidad: 6 },
      { itemId: 'c', nombre: 'Postre', cantidad: 1 },
    ],
    [
      { id: 'a', disponible: true },
      { id: 'b', disponible: false },
    ],
  );
  assert.deepEqual(r.lineas, [{ itemId: 'a', cantidad: 2 }]);
  assert.deepEqual(r.faltantes, ['Empanada', 'Postre']);
});

test('repetir desde Inicio: el último pedido cerrado de cada local, solo con productos disponibles', () => {
  const base = { localNombre: 'L', entrega: 'envio' as const, barrio: 'Centro', direccion: 'Calle 123', referencia: null };
  const pedidos = [
    { ...base, id: 'A', localId: 'l1', estado: 'entregado', actualizadoEn: '2026-11-20T10:00:00Z', lineas: [{ itemId: 'x', nombre: 'X', cantidad: 2 }] },
    { ...base, id: 'B', localId: 'l1', estado: 'entregado', actualizadoEn: '2026-11-24T10:00:00Z', lineas: [{ itemId: 'x', nombre: 'X', cantidad: 1 }, { itemId: 'y', nombre: 'Y', cantidad: 1 }] },
    { ...base, id: 'C', localId: 'l2', estado: 'cancelado', actualizadoEn: '2026-11-25T10:00:00Z', lineas: [{ itemId: 'z', nombre: 'Z', cantidad: 1 }] },
    { ...base, id: 'D', localId: 'l3', estado: 'retirado', actualizadoEn: '2026-11-22T10:00:00Z', lineas: [{ itemId: 'w', nombre: 'W', cantidad: 1 }] },
    { ...base, id: 'E', localId: 'l4', estado: 'entregado', actualizadoEn: '2026-11-23T10:00:00Z', lineas: [{ itemId: 'q', nombre: 'Q', cantidad: 1 }] },
  ];
  const locales = [
    { id: 'l1', menu: [{ id: 'x', disponible: true }, { id: 'y', disponible: false }] },
    { id: 'l2', menu: [{ id: 'z', disponible: true }] },
    { id: 'l3', menu: [{ id: 'w', disponible: true }] },
    { id: 'l4', menu: [{ id: 'q', disponible: false }] },
  ];
  const r = pedidosParaRepetir(pedidos, locales);
  assert.deepEqual(r.map((o) => o.pedidoId), ['B', 'D']); // l1 usa el más reciente (B); l2 cancelado, l4 sin disponibles
  assert.deepEqual(r[0].lineas, [{ itemId: 'x', cantidad: 1 }]);
  assert.deepEqual(r[0].faltantes, ['Y']);
  assert.equal(pedidosParaRepetir(pedidos, locales, 1).length, 1);
});

test('texto de hace cuánto, por día de calendario en Rafaela', () => {
  const ahora = new Date('2026-11-25T15:00:00Z');
  assert.equal(textoHace('2026-11-25T01:00:00Z', ahora), 'Ayer'); // 22:00 del 24 en Rafaela
  assert.equal(textoHace('2026-11-25T12:00:00Z', ahora), 'Hoy');
  assert.equal(textoHace('2026-11-24T20:00:00Z', ahora), 'Ayer');
  assert.equal(textoHace('2026-11-20T20:00:00Z', ahora), 'Hace 5 días');
});
