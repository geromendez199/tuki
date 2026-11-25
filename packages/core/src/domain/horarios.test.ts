import { test } from 'node:test';
import assert from 'node:assert/strict';
import { estaAbierto } from './clock';
import { franjaNueva, pausaActiva, recibePedidos, resumenSemana, textoPausa, validarHorario } from './horarios';

test('un horario válido no da errores', () => {
  assert.deepEqual(validarHorario([{ dias: [1, 2, 3, 4, 5], desde: '08:00', hasta: '20:00' }, { dias: [6], desde: '08:00', hasta: '12:30' }]), []);
  assert.deepEqual(validarHorario([franjaNueva()]), []);
  assert.deepEqual(validarHorario([]), []); // sin franjas = cerrado siempre, es válido
});

test('errores claros: sin días, hora mal escrita, cierre antes de abrir, franjas que se pisan', () => {
  assert.match(validarHorario([{ dias: [], desde: '08:00', hasta: '20:00' }])[0], /al menos un día/);
  assert.match(validarHorario([{ dias: [1], desde: '8:00', hasta: '20:00' }])[0], /08:30/);
  assert.match(validarHorario([{ dias: [1], desde: '20:00', hasta: '08:00' }])[0], /medianoche/);
  assert.match(validarHorario([{ dias: [1], desde: '08:00', hasta: '12:00' }, { dias: [1, 2], desde: '11:00', hasta: '14:00' }])[0], /lunes tiene franjas que se pisan/);
  // Mañana y tarde sin pisarse es lo normal.
  assert.deepEqual(validarHorario([{ dias: [1], desde: '08:00', hasta: '12:00' }, { dias: [1], desde: '16:00', hasta: '20:00' }]), []);
  assert.match(validarHorario(Array.from({ length: 15 }, () => ({ dias: [1], desde: '08:00', hasta: '09:00' })))[0], /hasta 14/);
});

test('resumen de la semana: lunes primero, cerrado los días sin franja', () => {
  const r = resumenSemana([{ dias: [1, 2, 3, 4, 5], desde: '08:00', hasta: '20:00' }, { dias: [6], desde: '08:00', hasta: '12:00' }, { dias: [1], desde: '21:00', hasta: '23:00' }]);
  assert.equal(r[0].dia, 'Lunes');
  assert.equal(r[0].horas, '08:00 a 20:00 y 21:00 a 23:00');
  assert.equal(r[5].horas, '08:00 a 12:00');
  assert.equal(r[6].dia, 'Domingo');
  assert.equal(r[6].horas, 'Cerrado');
});

test('la pausa corta los pedidos aunque el horario esté abierto', () => {
  const ahora = new Date('2026-11-25T15:00:00Z'); // miércoles 12:00 en Rafaela
  const local = { horario: [{ dias: [3], desde: '08:00', hasta: '20:00' }], pausadoHasta: null as string | null };
  assert.equal(recibePedidos(local, estaAbierto, ahora), true);
  assert.equal(recibePedidos({ ...local, pausadoHasta: '2026-11-25T15:30:00Z' }, estaAbierto, ahora), false);
  assert.equal(recibePedidos({ ...local, pausadoHasta: '2026-11-25T14:30:00Z' }, estaAbierto, ahora), true); // pausa vencida
  assert.equal(pausaActiva(null, ahora), false);
});

test('texto de la pausa', () => {
  const ahora = new Date('2026-11-25T15:00:00Z');
  assert.equal(textoPausa('2026-11-25T15:30:00Z', ahora), 'Pausado hasta las 12:30');
  assert.equal(textoPausa('2026-11-26T03:00:00Z', ahora), 'Pausado hasta mañana'); // medianoche de Rafaela
});
