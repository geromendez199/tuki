import { test } from 'node:test';
import assert from 'node:assert/strict';
import { destinoNotificacion, etiquetaCampana, sinLeer, textoCuando, type Notificacion } from './notificaciones';

const n = (id: string, leida: string | null): Notificacion => ({ id, tipo: 'pedido_entregado', titulo: 't', texto: null, pedido_id: 'PED-1', creada_en: '2026-11-25T10:00:00Z', leida_en: leida });

test('cuenta las no leídas', () => {
  assert.equal(sinLeer([n('1', null), n('2', '2026-11-25T11:00:00Z'), n('3', null)]), 2);
  assert.equal(sinLeer([]), 0);
});

test('cuándo, en palabras', () => {
  const ahora = new Date('2026-11-25T12:00:00Z');
  assert.equal(textoCuando('2026-11-25T11:59:40Z', ahora), 'Recién');
  assert.equal(textoCuando('2026-11-25T11:25:00Z', ahora), 'Hace 35 min');
  assert.equal(textoCuando('2026-11-25T09:00:00Z', ahora), 'Hace 3 h');
  assert.equal(textoCuando('2026-11-24T09:00:00Z', ahora), 'Ayer');
  assert.equal(textoCuando('2026-11-20T09:00:00Z', ahora), 'Hace 5 días');
});

test('destino según el tipo', () => {
  assert.equal(destinoNotificacion({ tipo: 'pedido_en_camino', pedido_id: 'PED-9' }), '/pedido/PED-9');
  assert.equal(destinoNotificacion({ tipo: 'pedido_nuevo', pedido_id: 'PED-9' }), '/comercio');
  assert.equal(destinoNotificacion({ tipo: 'cupon', pedido_id: null }), '/cupones');
  assert.equal(destinoNotificacion({ tipo: 'caso_resuelto', pedido_id: 'PED-9' }), '/ayuda');
  assert.equal(etiquetaCampana(0), 'Notificaciones');
  assert.equal(etiquetaCampana(3), 'Notificaciones, 3 sin leer');
});
