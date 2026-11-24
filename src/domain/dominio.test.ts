import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CRITERIOS_INICIALES, LOCALES, estadoInicial } from './catalog';
import { formatPesos, pesos } from './money';
import { resolverCena, evaluarPropuesta } from './totales';
import { reducir, confirmarCarrito } from './operaciones';
import { coincide } from './busqueda';
import { demoNow, estaAbierto } from './clock';
import { PROPUESTAS } from './catalog';
import type { OpsState } from './types';

test('formatea importes en es-AR con enteros en centavos', () => {
  assert.equal(formatPesos(pesos(28000)), '$28.000');
  assert.equal(formatPesos(pesos(1000)), '$1.000');
  assert.equal(formatPesos(12345), '$123,45');
});

test('cena para tres: encuentra $28.000 y descarta $31.000 por presupuesto', () => {
  const { coincidencias, fueraDeLimite } = resolverCena(CRITERIOS_INICIALES);
  assert.equal(coincidencias.length, 1);
  assert.equal(coincidencias[0].localNombre, 'Pizzería Demo Roca');
  assert.equal(coincidencias[0].total, pesos(28000));
  assert.equal(coincidencias[0].comida, pesos(26000));
  assert.equal(coincidencias[0].envio, pesos(2000));
  assert.deepEqual(coincidencias[0].demora, { min: 30, max: 40 });

  const yrigoyen = fueraDeLimite.find((e) => e.localId === 'loc-yrigoyen')!;
  assert.equal(yrigoyen.total, pesos(31000));
  assert.equal(yrigoyen.excedePresupuesto, pesos(1000));
  assert.equal(yrigoyen.cumple, false);
  assert.ok(yrigoyen.motivos.some((m) => m.includes('$1.000')));
});

test('cena: la opción de $28.000 que tarda 55-65 min queda fuera por tiempo', () => {
  const oeste = resolverCena(CRITERIOS_INICIALES).fueraDeLimite.find((e) => e.localId === 'loc-oeste')!;
  assert.equal(oeste.total, pesos(28000));
  assert.equal(oeste.excedeEspera, 20);
  assert.ok(oeste.motivos.some((m) => m.includes('65 min')));
});

test('al pasar a retiro el envío es cero y la primera vale $26.000', () => {
  const { coincidencias } = resolverCena({ ...CRITERIOS_INICIALES, entrega: 'retiro' });
  assert.equal(coincidencias[0].total, pesos(26000));
  assert.equal(coincidencias[0].envio, 0);
});

test('la vegetariana es obligatoria cuando se pide', () => {
  const prop = PROPUESTAS.find((p) => p.id === 'prop-roca')!;
  const sinVeg = evaluarPropuesta(prop, { ...CRITERIOS_INICIALES, vegetariano: true, presupuesto: pesos(90000) });
  assert.equal(sinVeg?.cumple, true);
  const soloCarne = { ...prop, lineas: [{ itemId: 'piz-lomo-2', cantidad: 2 }] };
  const r = evaluarPropuesta(soloCarne, { ...CRITERIOS_INICIALES, presupuesto: pesos(90000) });
  assert.equal(r?.cumple, false);
  assert.ok(r?.motivos.some((m) => m.includes('vegetariana')));
});

test('confirmar el carrito dos veces con el mismo intento genera un solo pedido y un solo pago', () => {
  let s: OpsState = estadoInicial('cena');
  s = reducir(s, {
    tipo: 'ELEGIR_CARRITO',
    carrito: {
      localId: 'loc-roca',
      propuestaId: 'prop-roca',
      lineas: [{ itemId: 'piz-muzza-2', cantidad: 1 }, { itemId: 'tar-veg-1', cantidad: 1 }],
      entrega: 'envio',
      barrio: 'Centro',
      propina: 0,
    },
  });
  const una = confirmarCarrito(s, 'INT-A');
  assert.equal(una.pedidos.length, 1);
  assert.equal(una.pedidos[0].total, pesos(28000));
  assert.equal(una.pedidos[0].pago.monto, pesos(28000));
  const dos = confirmarCarrito({ ...una, cart: null }, 'INT-A');
  assert.equal(dos.pedidos.length, 1);
});

test('reintegro de la tarta: se aplica una sola vez aunque se repita la acción', () => {
  let s = estadoInicial('reclamo');
  s = reducir(s, { tipo: 'ABRIR_CASO', pedidoId: 'PED-0001', faltantes: [{ itemId: 'tar-veg-1', cantidad: 1 }], solicitud: 'reintegro', explicacion: 'No vino' });
  const casoId = s.casos[0].id;
  s = reducir(s, { tipo: 'TOMAR_CASO', casoId });
  const una = reducir(s, { tipo: 'APLICAR_SOLUCION', casoId });
  const dos = reducir(una, { tipo: 'APLICAR_SOLUCION', casoId });
  assert.equal(una.casos[0].estado, 'reintegro_solicitado');
  assert.equal(una.casos[0].solucion?.monto, pesos(8000));
  assert.deepEqual(dos.casos[0].eventos.length, una.casos[0].eventos.length);
  const acreditado = reducir(dos, { tipo: 'ACREDITAR_REINTEGRO', casoId });
  assert.equal(acreditado.casos[0].estado, 'resuelto');
  const otraVez = reducir(acreditado, { tipo: 'ACREDITAR_REINTEGRO', casoId });
  assert.equal(otraVez.casos[0].eventos.length, acreditado.casos[0].eventos.length);
});

test('no se reintegra más de lo cobrado por la línea', () => {
  let s = estadoInicial('reclamo');
  s = reducir(s, { tipo: 'ABRIR_CASO', pedidoId: 'PED-0001', faltantes: [{ itemId: 'tar-veg-1', cantidad: 1 }, { itemId: 'piz-muzza-2', cantidad: 5 }], solicitud: 'reintegro', explicacion: '' });
  assert.equal(s.casos[0].items.find((i) => i.itemId === 'piz-muzza-2')?.cantidad, 1); // nunca más de lo comprado
  const casoId = s.casos[0].id;
  const t = reducir(s, { tipo: 'APLICAR_SOLUCION', casoId });
  assert.equal(t.casos[0].solucion?.monto, pesos(26000));
  assert.equal(t.casos[0].estado, 'reintegro_solicitado');
});

test('la reposición queda prometida hasta la entrega y se puede reabrir el mismo caso', () => {
  let s = estadoInicial('reclamo');
  s = reducir(s, { tipo: 'ABRIR_CASO', pedidoId: 'PED-0001', faltantes: [{ itemId: 'tar-veg-1', cantidad: 1 }], solicitud: 'reposicion', explicacion: '' });
  const casoId = s.casos[0].id;
  s = reducir(s, { tipo: 'APLICAR_SOLUCION', casoId });
  assert.equal(s.casos[0].estado, 'reposicion_prometida');
  s = reducir(s, { tipo: 'CONFIRMAR_REPOSICION', casoId });
  assert.equal(s.casos[0].estado, 'resuelto');
  s = reducir(s, { tipo: 'REABRIR_CASO', casoId });
  assert.equal(s.casos.length, 1);
  assert.notEqual(s.casos[0].estado, 'resuelto');
});

test('fuera de horario de atención el reclamo queda guardado con fecha de retoma', () => {
  let s = estadoInicial('reclamo');
  s = reducir(s, { tipo: 'AVANZAR_RELOJ', minutos: 60 }); // 21:30 del viernes
  s = reducir(s, { tipo: 'ABRIR_CASO', pedidoId: 'PED-0001', faltantes: [{ itemId: 'tar-veg-1', cantidad: 1 }], solicitud: 'reintegro', explicacion: '' });
  assert.ok(s.casos[0].proximaActualizacion);
  assert.ok(s.casos[0].eventos.some((e) => e.texto.includes('Fuera de horario')));
});

test('reloj de demo: local abierto a las 20:30 y cerrado a las 00:30', () => {
  const horario = LOCALES[0].horario;
  assert.equal(estaAbierto(horario, demoNow(0)), true);
  assert.equal(estaAbierto(horario, demoNow(240)), false); // 00:30 del sábado
});

test('búsqueda tolera mayúsculas, tildes y plurales', () => {
  assert.equal(coincide('TARTAS', 'Tarta individual vegetariana'), true);
  assert.equal(coincide('pizza muzzarélla', 'Pizza muzzarella para dos'), true);
  assert.equal(coincide('botines', 'Tarta individual vegetariana'), false);
  assert.equal(coincide('pizzas', 'Pizzería Demo Roca Pizza muzzarella'), true);
});
