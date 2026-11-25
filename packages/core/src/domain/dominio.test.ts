import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CRITERIOS_INICIALES } from './catalog';
import { formatPesos, pesos } from './money';
import { calcularTotales } from './totales';
import { coincide } from './busqueda';
import { buscarOfertas } from './buscarOfertas';
import { estaAbierto, proximaApertura, cierreActual, formatHora } from './clock';
import { siguientePaso, pedidoCerrado, progresoPedido } from './estados';
import { LOCALES_PRUEBA } from './fixtures.test-data';
import { horarioLineas, nombreDias } from './horario';

// 2026-11-27 20:30 en Rafaela (viernes) = 23:30 UTC.
const VIERNES_2030 = new Date('2026-11-27T23:30:00Z');

test('formatea importes en es-AR con enteros en centavos', () => {
  assert.equal(formatPesos(pesos(28000)), '$28.000');
  assert.equal(formatPesos(pesos(1000)), '$1.000');
  assert.equal(formatPesos(12345), '$123,45');
});

test('horario en lenguaje claro: días agrupados y franjas', () => {
  assert.equal(nombreDias([1, 2, 3, 4, 5]), 'Lunes a viernes');
  assert.equal(nombreDias([6]), 'Sábados');
  assert.equal(nombreDias([0, 1, 2, 3, 4, 5, 6]), 'Todos los días');
  assert.deepEqual(horarioLineas([{ dias: [1, 2, 3, 4, 5], desde: '08:00', hasta: '20:00' }]), [{ dias: 'Lunes a viernes', horas: '08:00 a 20:00' }]);
});

test('un plato no disponible marca el pedido como no disponible', () => {
  const locales = structuredClone(LOCALES_PRUEBA);
  locales[0].menu[0].disponible = false; // pizza muzzarella agotada
  const t = calcularTotales(locales[0], [{ itemId: 'piz-muzza-2', cantidad: 1 }], { entrega: 'retiro', barrio: 'Centro', propina: 0 });
  assert.equal(t.disponible, false);
});

test('envío fuera de zona: no cubre el barrio y ofrece retiro', () => {
  const t = calcularTotales(LOCALES_PRUEBA[1], [{ itemId: 'nok-2', cantidad: 1 }], { entrega: 'envio', barrio: 'Oeste', propina: 0 });
  assert.equal(t.cubreBarrio, false);
  const r = calcularTotales(LOCALES_PRUEBA[1], [{ itemId: 'nok-2', cantidad: 1 }], { entrega: 'retiro', barrio: 'Oeste', propina: 0 });
  assert.equal(r.cubreBarrio, true);
});

test('horarios en hora de Rafaela, con horario cortado', () => {
  const libreria = LOCALES_PRUEBA[3];
  assert.equal(estaAbierto(LOCALES_PRUEBA[0].horario, VIERNES_2030), true);
  assert.equal(cierreActual(LOCALES_PRUEBA[0].horario, VIERNES_2030), '23:30');
  assert.equal(estaAbierto(libreria.horario, VIERNES_2030), true); // 17 a 21
  const viernes1400 = new Date('2026-11-27T17:00:00Z'); // corte del mediodía
  assert.equal(estaAbierto(libreria.horario, viernes1400), false);
  assert.equal(proximaApertura(libreria.horario, viernes1400), 'hoy a las 17:00');
  assert.equal(formatHora(VIERNES_2030), '20:30');
});

test('estados: siguiente paso según la entrega', () => {
  assert.equal(siguientePaso({ estado: 'preparacion', entrega: 'envio' }), 'listo_reparto');
  assert.equal(siguientePaso({ estado: 'preparacion', entrega: 'retiro' }), 'listo_retiro');
  assert.equal(siguientePaso({ estado: 'entregado', entrega: 'envio' }), null);
  assert.equal(pedidoCerrado({ estado: 'retirado' }), true);
  assert.equal(progresoPedido({ estado: 'confirmado', entrega: 'envio' }), 0);
  assert.equal(progresoPedido({ estado: 'entregado', entrega: 'envio' }), 1);
});

test('búsqueda tolera mayúsculas, tildes y plurales', () => {
  assert.equal(coincide('TARTAS', 'Tarta individual vegetariana'), true);
  assert.equal(coincide('pizza muzzarélla', 'Pizza muzzarella para dos'), true);
  assert.equal(coincide('botines', 'Tarta individual vegetariana'), false);
  assert.ok(buscarOfertas('cuaderno', LOCALES_PRUEBA).some((h) => h.local.id === 'loc-libreria-roca'));
});

test('sin barrio elegido, el envío no cubre ningún barrio en vez de suponer uno', () => {
  assert.equal(CRITERIOS_INICIALES.barrio, '');
  const t = calcularTotales(LOCALES_PRUEBA[0], [{ itemId: 'piz-muzza-2', cantidad: 1 }], { entrega: 'envio', barrio: CRITERIOS_INICIALES.barrio, propina: 0 });
  assert.equal(t.cubreBarrio, false);
});
