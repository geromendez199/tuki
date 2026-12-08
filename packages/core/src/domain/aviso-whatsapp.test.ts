import { test } from 'node:test';
import assert from 'node:assert/strict';
import { enlaceAvisoTurno, mensajeAvisoTurno, telefonoParaWhatsapp } from './aviso-whatsapp';

const base = {
  local: 'Cancha del Parque',
  cancha: 'Cancha 1',
  iniciaEn: '2026-12-10T22:00:00Z', // 19:00 en Rafaela (UTC-3)
  zonaHoraria: 'America/Argentina/Buenos_Aires',
  estado: 'pendiente' as const,
  codigo: 'AB12CD',
  cliente: 'Lucía Pérez',
  sena: '$ 3.000',
};

test('teléfono: deja sólo dígitos y exige código de país', () => {
  assert.equal(telefonoParaWhatsapp('+54 9 3492 55-5123'), '5493492555123');
  assert.equal(telefonoParaWhatsapp('3492555'), null);
  assert.equal(telefonoParaWhatsapp(null), null);
});

test('mensaje de turno pendiente incluye hora local, código y seña', () => {
  const m = mensajeAvisoTurno(base);
  assert.match(m, /^Hola Lucía!/);
  assert.match(m, /19:00/);
  assert.match(m, /AB12CD/);
  assert.match(m, /seña de \$ 3\.000/);
});

test('mensaje de turno confirmado no pide seña', () => {
  const m = mensajeAvisoTurno({ ...base, estado: 'confirmado', sena: null });
  assert.match(m, /está confirmado/);
  assert.doesNotMatch(m, /seña/);
});

test('sin seña en un turno pendiente no inventa un monto', () => {
  assert.doesNotMatch(mensajeAvisoTurno({ ...base, sena: null }), /seña de/);
});

test('enlace: wa.me al número del cliente con el texto codificado; null sin teléfono', () => {
  const url = enlaceAvisoTurno('+54 9 3492 555123', base);
  assert.ok(url?.startsWith('https://wa.me/5493492555123?text='));
  assert.ok(url && decodeURIComponent(url.split('text=')[1]!).includes('Cancha del Parque'));
  assert.equal(enlaceAvisoTurno(null, base), null);
});
