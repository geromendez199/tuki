import { test } from 'node:test';
import assert from 'node:assert/strict';
import { REQUISITOS } from './requisitos';

test('250 requisitos con IDs únicos y rangos por módulo', () => {
  assert.equal(REQUISITOS.length, 250);
  assert.equal(new Set(REQUISITOS.map((r) => r.id)).size, 250);
  const rango = (m: string) => REQUISITOS.filter((r) => r.modulo === m).map((r) => Number(r.id));
  assert.deepEqual([Math.min(...rango('Cliente')), Math.max(...rango('Cliente'))], [1, 80]);
  assert.deepEqual([Math.min(...rango('Repartidor')), Math.max(...rango('Repartidor'))], [81, 145]);
  assert.deepEqual([Math.min(...rango('Comercio')), Math.max(...rango('Comercio'))], [146, 210]);
  assert.deepEqual([Math.min(...rango('Administración')), Math.max(...rango('Administración'))], [211, 250]);
});

test('ningún requisito figura como VERIFIED sin evidencia', () => {
  assert.equal(REQUISITOS.filter((r) => r.estado === 'VERIFIED').length, 0);
});
