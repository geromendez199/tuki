import { test } from 'node:test';
import assert from 'node:assert/strict';
import { accionEntrega, codigoValido, entregaActiva, enlaceNavegacion, mensajeCodigoIncorrecto, puedeLiberar, soloDigitos } from './reparto';

test('acciones del repartidor siguen la cadena del envío', () => {
  assert.equal(accionEntrega('preparacion'), null);
  assert.deepEqual(accionEntrega('listo_reparto'), { texto: 'Ya retiré el pedido', desde: 'listo_reparto' });
  assert.deepEqual(accionEntrega('en_camino'), { texto: 'Lo entregué', desde: 'en_camino' });
  assert.equal(accionEntrega('entregado'), null);
});

test('solo se libera antes de retirar', () => {
  assert.equal(puedeLiberar('preparacion'), true);
  assert.equal(puedeLiberar('listo_reparto'), true);
  assert.equal(puedeLiberar('en_camino'), false);
  assert.equal(entregaActiva('entregado'), false);
});

test('enlaces de navegación externa', () => {
  assert.equal(enlaceNavegacion({ lat: -31.25, lng: -61.49 }), 'https://www.google.com/maps/dir/?api=1&destination=-31.25,-61.49');
  assert.ok(enlaceNavegacion('San Martín 100').includes('San%20Mart%C3%ADn%20100%2C%20Rafaela'));
});

test('el código de entrega son 4 dígitos', () => {
  assert.equal(codigoValido('0420'), true);
  assert.equal(codigoValido(' 1234 '), true);
  assert.equal(codigoValido('123'), false);
  assert.equal(codigoValido('12a4'), false);
  assert.equal(soloDigitos('12-34 56'), '1234');
});

test('mensaje tras un código equivocado', () => {
  assert.match(mensajeCodigoIncorrecto(3, false), /quedan 3 intentos/);
  assert.match(mensajeCodigoIncorrecto(1, false), /queda 1 intento/);
  assert.match(mensajeCodigoIncorrecto(0, true), /Atención/);
});
