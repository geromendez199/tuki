import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  duracionMinutos,
  grillaInicios,
  minutosParaVencer,
  reservaPendienteVigente,
  senaCentavos,
  seSolapan,
} from './turnos';

const t = (iso: string) => new Date(iso);

test('dos turnos que se tocan en el borde no se solapan', () => {
  const a = { inicia: t('2026-12-05T20:00:00-03:00'), termina: t('2026-12-05T21:00:00-03:00') };
  const b = { inicia: t('2026-12-05T21:00:00-03:00'), termina: t('2026-12-05T22:00:00-03:00') };
  assert.equal(seSolapan(a, b), false);
  assert.equal(seSolapan(b, a), false);
});

test('un turno que entra un minuto dentro de otro sí se solapa', () => {
  const a = { inicia: t('2026-12-05T20:00:00-03:00'), termina: t('2026-12-05T21:00:00-03:00') };
  const b = { inicia: t('2026-12-05T20:59:00-03:00'), termina: t('2026-12-05T22:00:00-03:00') };
  assert.equal(seSolapan(a, b), true);
});

test('un turno contenido dentro de otro se solapa', () => {
  const a = { inicia: t('2026-12-05T18:00:00-03:00'), termina: t('2026-12-05T23:00:00-03:00') };
  const b = { inicia: t('2026-12-05T19:00:00-03:00'), termina: t('2026-12-05T20:00:00-03:00') };
  assert.equal(seSolapan(a, b), true);
});

test('duracion en minutos', () => {
  assert.equal(duracionMinutos({ inicia: t('2026-12-05T20:00:00Z'), termina: t('2026-12-05T21:30:00Z') }), 90);
});

test('seña: misma fórmula que el servidor, división entera hacia abajo', () => {
  // 20% de 199.999 centavos = 39.999,8 → trunca a 39.999 (igual que el servidor).
  assert.equal(senaCentavos(199_999, 20), 39_999);
  assert.equal(senaCentavos(1_500_000, 20), 300_000);
  assert.equal(senaCentavos(1_500_000, 0), 0);
  assert.equal(senaCentavos(1_500_000, 100), 1_500_000);
});

test('seña rechaza porcentajes fuera de rango o no enteros', () => {
  assert.throws(() => senaCentavos(1000, -1), RangeError);
  assert.throws(() => senaCentavos(1000, 101), RangeError);
  assert.throws(() => senaCentavos(1000, 20.5), RangeError);
  assert.throws(() => senaCentavos(1000.5, 20), RangeError);
});

test('una reserva pendiente vence según expires_at', () => {
  const ahora = t('2026-12-05T20:00:00Z');
  const viva = { estado: 'pending_payment' as const, expires_at: '2026-12-05T20:10:00Z' };
  const vencida = { estado: 'pending_payment' as const, expires_at: '2026-12-05T19:59:00Z' };
  const confirmada = { estado: 'confirmed' as const, expires_at: null };
  assert.equal(reservaPendienteVigente(viva, ahora), true);
  assert.equal(reservaPendienteVigente(vencida, ahora), false);
  assert.equal(reservaPendienteVigente(confirmada, ahora), false);
  assert.equal(minutosParaVencer(viva, ahora), 10);
  assert.equal(minutosParaVencer(vencida, ahora), 0);
  assert.equal(minutosParaVencer(confirmada, ahora), 0);
});

test('grilla de inicios: el turno completo tiene que entrar antes del cierre', () => {
  // Cancha de 20:00 a 23:00 (1200 a 1380), turnos de 60 min cada 30 min.
  assert.deepEqual(grillaInicios(1200, 1380, 60, 30), [1200, 1230, 1260, 1290, 1320]);
  // Turno de 90 min: el último inicio posible es 21:30.
  assert.deepEqual(grillaInicios(1200, 1380, 90, 30), [1200, 1230, 1260, 1290]);
  assert.deepEqual(grillaInicios(600, 500, 60, 30), []);
});

test('grilla rechaza paso o duración no positivos', () => {
  assert.throws(() => grillaInicios(0, 60, 0, 30), RangeError);
  assert.throws(() => grillaInicios(0, 60, 60, 0), RangeError);
});
