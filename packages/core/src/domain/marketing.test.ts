import { test } from 'node:test';
import assert from 'node:assert/strict';
import { describirPromo, estadoVisible, parteComercio, totalConDescuento, usoPresupuesto, validarPromo, type DatosPromo } from './marketing';

const base: DatosPromo = { codigo: 'VERANO20', nombre: 'Verano', tipo: 'percent', valor: '20', minimo: '500', solo_nuevos: false, limite_usuario: '1', desde: '2026-12-01', hasta: '2026-12-31', parte_tuki: '70', tope: '10000', comercios: [], dias: [], hora_desde: '', hora_hasta: '' };

test('promo válida no tiene errores', () => assert.deepEqual(validarPromo(base), {}));
test('errores por campo', () => {
  const e = validarPromo({ ...base, codigo: 'a b', nombre: 'x', valor: '150', limite_usuario: '0', parte_tuki: '120', tope: '0', desde: '2026-12-31', hasta: '2026-12-01' });
  assert.ok(e.codigo && e.nombre && e.valor && e.limite_usuario && e.parte_tuki && e.tope && e.hasta);
});
test('envío gratis no pide valor; monto fijo sí', () => {
  assert.equal(validarPromo({ ...base, tipo: 'free_delivery', valor: '' }).valor, undefined);
  assert.ok(validarPromo({ ...base, tipo: 'fixed', valor: '' }).valor);
});
test('coma decimal y código en minúsculas', () => {
  assert.deepEqual(validarPromo({ ...base, codigo: 'verano20', tipo: 'fixed', valor: '500,5' }), {});
});
test('descripciones y partes', () => {
  assert.equal(describirPromo({ tipo: 'percent', valor: 20 }), '20 % de descuento');
  assert.equal(describirPromo({ tipo: 'free_delivery', valor: 0 }), 'Envío gratis');
  assert.equal(parteComercio(70), 30);
  assert.equal(usoPresupuesto({ gastado: 250, tope: 1000 }), 0.25);
  assert.equal(usoPresupuesto({ gastado: 2000, tope: 1000 }), 1);
  assert.equal(totalConDescuento(1000, 1500), 0);
});
test('estado visible mezcla estado y fechas', () => {
  const ahora = new Date('2026-12-15T12:00:00Z');
  assert.equal(estadoVisible({ estado: 'active', desde: '2026-12-01T00:00:00Z', hasta: '2026-12-31T00:00:00Z', vigente: true }, ahora), 'Vigente');
  assert.equal(estadoVisible({ estado: 'active', desde: '2027-01-01T00:00:00Z', hasta: '2027-01-31T00:00:00Z', vigente: false }, ahora), 'Programada');
  assert.equal(estadoVisible({ estado: 'active', desde: '2026-11-01T00:00:00Z', hasta: '2026-11-30T00:00:00Z', vigente: false }, ahora), 'Vencida');
  assert.equal(estadoVisible({ estado: 'paused', desde: '2026-12-01T00:00:00Z', hasta: '2026-12-31T00:00:00Z', vigente: false }, ahora), 'Pausada');
});

import { describirCuando } from './marketing';
test('días y horarios: validación y texto', () => {
  assert.ok(validarPromo({ ...base, hora_desde: '18:00' }).hora_hasta);
  assert.ok(validarPromo({ ...base, hora_desde: '25:00', hora_hasta: '26:00' }).hora_desde);
  assert.deepEqual(validarPromo({ ...base, hora_desde: '18:00', hora_hasta: '21:30' }), {});
  assert.equal(describirCuando({ dias: [3, 1], hora_desde: '18:00', hora_hasta: '21:00' }), 'Lun, Mié de 18:00 a 21:00');
  assert.equal(describirCuando({ dias: [0, 1, 2, 3, 4, 5, 6], hora_desde: null, hora_hasta: null }), '');
});
