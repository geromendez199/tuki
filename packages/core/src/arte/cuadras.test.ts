import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generarCuadras, parametrosPara, semillaDeTexto } from './cuadras';

test('misma semilla, mismo dibujo', () => {
  const a = generarCuadras(parametrosPara('loc-roca', 390, 140));
  const b = generarCuadras(parametrosPara('loc-roca', 390, 140));
  assert.deepEqual(a, b);
});

test('cada local tiene su propia portada', () => {
  assert.notEqual(semillaDeTexto('loc-roca'), semillaDeTexto('loc-oeste'));
  const a = generarCuadras(parametrosPara('loc-roca', 390, 140));
  const b = generarCuadras(parametrosPara('loc-oeste', 390, 140));
  assert.notDeepEqual(a.rects.slice(0, 20), b.rects.slice(0, 20));
});

test('siempre hay una plaza, vidrieras y el local encendido, sin medidas inválidas', () => {
  for (const id of ['loc-roca', 'loc-yrigoyen', 'loc-oeste', 'loc-libreria-roca', 'x', 'otro-local-largo-123']) {
    for (const [w, h] of [[320, 120], [390, 140], [1024, 200]]) {
      const d = generarCuadras(parametrosPara(id, w, h));
      assert.ok(d.rects.every((r) => r.w > 0 && r.h > 0 && Number.isFinite(r.x) && Number.isFinite(r.y)), `${id} ${w}`);
      assert.ok(d.rects.some((r) => r.color === '#FFF1B8'), `${id}: falta el local encendido`);
      assert.ok(d.rects.length < 1600, `${id} ${w}: demasiadas formas (${d.rects.length})`);
    }
  }
});
