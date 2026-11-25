import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CRITERIOS_INICIALES } from './catalog';
import { formatPesos, pesos } from './money';
import { resolverCena, calcularTotales } from './totales';
import { propuestaParaLocal, generarPropuestas } from './propuestas';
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

test('la propuesta se arma desde el menú: tarta vegetariana + pizza para dos', () => {
  const roca = LOCALES_PRUEBA[0];
  const p = propuestaParaLocal(roca, { personas: 3, vegetariano: true })!;
  assert.deepEqual(
    p.lineas.sort((a, b) => a.itemId.localeCompare(b.itemId)),
    [{ itemId: 'piz-muzza-2', cantidad: 1 }, { itemId: 'tar-veg-1', cantidad: 1 }],
  );
});

test('cena para tres: $28.000 coincide y $31.000 queda fuera por $1.000', () => {
  const { coincidencias, fueraDeLimite } = resolverCena({ ...CRITERIOS_INICIALES, barrio: 'Centro' }, LOCALES_PRUEBA);
  const roca = coincidencias.find((e) => e.localId === 'loc-roca')!;
  assert.ok(roca, 'Pizzería Demo Roca debería coincidir');
  assert.equal(roca.total, pesos(28000));
  assert.equal(roca.comida, pesos(26000));
  assert.deepEqual(roca.demora, { min: 30, max: 40 });
  assert.ok(!coincidencias.some((e) => e.total === pesos(31000)));
  const yrigoyen = fueraDeLimite.find((e) => e.localId === 'loc-yrigoyen')!;
  assert.equal(yrigoyen.total, pesos(31000));
  assert.equal(yrigoyen.excedePresupuesto, pesos(1000));
  assert.ok(yrigoyen.motivos.some((m) => m.includes('$1.000')));
});

test('la rotisería que tarda 55–65 min queda fuera por tiempo, no por precio', () => {
  const oeste = resolverCena(CRITERIOS_INICIALES, LOCALES_PRUEBA).fueraDeLimite.find((e) => e.localId === 'loc-oeste')!;
  assert.equal(oeste.excedePresupuesto, 0);
  assert.equal(oeste.excedeEspera, 20);
});

test('al pasar a retiro el envío es cero y la propuesta de Roca vale $26.000', () => {
  const { coincidencias } = resolverCena({ ...CRITERIOS_INICIALES, entrega: 'retiro' }, LOCALES_PRUEBA);
  const roca = coincidencias.find((e) => e.localId === 'loc-roca')!;
  assert.equal(roca.total, pesos(26000));
  assert.equal(roca.envio, 0);
});

test('horario en lenguaje claro: días agrupados y franjas', () => {
  assert.equal(nombreDias([1, 2, 3, 4, 5]), 'Lunes a viernes');
  assert.equal(nombreDias([6]), 'Sábados');
  assert.equal(nombreDias([0, 1, 2, 3, 4, 5, 6]), 'Todos los días');
  assert.deepEqual(horarioLineas([{ dias: [1, 2, 3, 4, 5], desde: '08:00', hasta: '20:00' }]), [{ dias: 'Lunes a viernes', horas: '08:00 a 20:00' }]);
});

test('solo los locales gastronómicos generan propuestas de cena', () => {
  const ids = generarPropuestas(LOCALES_PRUEBA, { personas: 2, vegetariano: false }).map((p) => p.localId);
  assert.ok(!ids.includes('loc-libreria-roca'));
});

test('un producto sin porciones conocidas (0) queda en la carta pero nunca entra en la cena', () => {
  const locales = structuredClone(LOCALES_PRUEBA);
  const base = locales[0].menu[0];
  locales[0].menu.push({ ...base, id: 'sin-dato-1', nombre: 'Tarta sin rendimiento', precio: 1, vegetariano: true, porciones: 0, disponible: true });
  for (const personas of [2, 3, 4]) {
    for (const vegetariano of [true, false]) {
      const p = propuestaParaLocal(locales[0], { personas, vegetariano });
      assert.ok(!p || !p.lineas.some((l) => l.itemId === 'sin-dato-1'), `personas=${personas} veg=${vegetariano}`);
    }
  }
  const menu = locales[0].menu.find((m) => m.id === 'sin-dato-1');
  assert.ok(menu, 'el producto sigue en la carta');
});

test('un plato no disponible marca la propuesta y no se usa al armarla', () => {
  const locales = structuredClone(LOCALES_PRUEBA);
  locales[0].menu[0].disponible = false; // pizza muzzarella agotada
  const p = propuestaParaLocal(locales[0], { personas: 3, vegetariano: true })!;
  assert.ok(!p.lineas.some((l) => l.itemId === 'piz-muzza-2'));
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

test('sin barrio elegido, el envío pide elegirlo en vez de suponer uno', () => {
  const { coincidencias, fueraDeLimite } = resolverCena(CRITERIOS_INICIALES, LOCALES_PRUEBA);
  assert.equal(CRITERIOS_INICIALES.barrio, '');
  assert.equal(coincidencias.length, 0);
  assert.ok(fueraDeLimite.every((e) => e.motivos.includes('Elegí tu barrio para ver si llega')));
});
