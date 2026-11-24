import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validarAlta, documentosRequeridos, codigoAlta, pasosAlta, type FormularioAlta } from './alta';

const ok: FormularioAlta = {
  nombreComercial: 'Almacén Demo Norte',
  rubro: 'Supermercados y Autoservicios',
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
  assert.ok(validarAlta({ ...ok, rubro: 'Rubro inventado' }).rubro, 'un rubro fuera de la taxonomía no se acepta');
  assert.equal(e.barrio, undefined);
});

test('código y pasos de una solicitud', () => {
  assert.equal(codigoAlta(7), 'ALT-0007');
  assert.equal(pasosAlta('pendiente').filter((p) => p.hecho).length, 1);
  assert.equal(pasosAlta('verificada').filter((p) => p.hecho).length, 3);
});

test('cada método pide documentación', () => {
  for (const m of ['constancia_inscripcion', 'visita_presencial', 'cbu_titular'] as const) {
    assert.ok(documentosRequeridos(m).length > 0);
  }
});
