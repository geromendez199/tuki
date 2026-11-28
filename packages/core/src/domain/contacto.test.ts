import { test } from 'node:test';
import assert from 'node:assert/strict';
import { enlaceWhatsappConTexto, mensajeConsulta, mensajeTurno } from './contacto';

test('WhatsApp con texto: número solo con dígitos y texto codificado', () => {
  const url = enlaceWhatsappConTexto('+54 9 3492 68-0779', 'Hola, ¿todo bien?');
  assert.equal(url, 'https://wa.me/5493492680779?text=Hola%2C%20%C2%BFtodo%20bien%3F');
});

test('mensaje del turno con y sin nombre', () => {
  assert.equal(
    mensajeTurno({ quien: 'Ana Pérez', servicio: 'Eventos', dia: 'lunes 30 de noviembre', hora: '10:00' }),
    'Hola, soy Ana Pérez. Reservé un turno por Tuki: Eventos, el lunes 30 de noviembre a las 10:00. ¿Me confirmás? Gracias.',
  );
  assert.ok(mensajeTurno({ servicio: 'Eventos', dia: 'lunes', hora: '10:00' }).startsWith('Hola. Reservé'));
});

test('mensaje para consultar un servicio', () => {
  assert.equal(mensajeConsulta('Inmobiliario'), 'Hola, vi en Tuki el servicio de Inmobiliario y quería consultar disponibilidad y precio. ¡Gracias!');
});
