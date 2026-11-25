import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lineasParaRepetir } from './repetir';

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
