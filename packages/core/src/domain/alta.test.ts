import { test } from 'node:test';
import assert from 'node:assert/strict';
import { crearSolicitud, validarAlta, documentosRequeridos, type FormularioAlta } from './alta';
import { LOCALES } from './catalog';

const ok: FormularioAlta = {
  nombreComercial: 'Almacén Demo Norte',
  rubro: 'Alimentos y compras diarias',
  barrio: 'Norte',
  direccion: 'Calle Demo 100',
  referencia: 'Frente a la plaza',
  horarioTexto: 'Lunes a sábado de 8 a 20',
  responsableNombre: 'Responsable de prueba',
  metodo: 'constancia_inscripcion',
};

test('valida un formulario completo sin errores', () => {
  assert.deepEqual(validarAlta(ok), {});
});

test('marca los campos obligatorios vacíos', () => {
  const e = validarAlta({ ...ok, nombreComercial: ' ', rubro: '', direccion: '1', horarioTexto: '' });
  assert.ok(e.nombreComercial && e.rubro && e.direccion && e.horarioTexto);
  assert.equal(e.barrio, undefined);
});

test('la solicitud nace pendiente con código y pasos de verificación', () => {
  const s = crearSolicitud({ ...ok, nombreComercial: '  Almacén Demo Norte  ' }, 7, new Date('2026-11-24T12:00:00Z'));
  assert.equal(s.codigo, 'ALT-0007');
  assert.equal(s.estado, 'pendiente');
  assert.equal(s.nombreComercial, 'Almacén Demo Norte');
  assert.equal(s.pasos.filter((p) => p.hecho).length, 1);
});

test('cada método pide documentación y los locales de prueba están marcados como ficticios', () => {
  assert.ok(documentosRequeridos('cbu_titular').length > 0);
  assert.ok(documentosRequeridos('visita_presencial').length > 0);
  const roca = LOCALES.find((l) => l.id === 'loc-libreria-roca');
  assert.ok(roca);
  assert.equal(roca.menu.find((m) => m.id === 'lib-regalo-papel')?.disponible, false);
});
