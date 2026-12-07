import { horaLocal } from '@/lib/publico';

/** Traduce los códigos de error de las funciones de reserva a mensajes para la persona. */
export function mensajeReserva(error: unknown): string {
  const texto = error instanceof Error ? error.message : String(error ?? '');
  if (texto.includes('turno_ocupado')) return 'Ese horario se ocupó hace un momento. Elegí otro.';
  if (texto.includes('hold_vencido')) return 'Se venció el tiempo para reservar ese turno. Elegí de nuevo.';
  if (texto.includes('contacto_requerido')) return 'Para reservar necesitamos un teléfono de contacto.';
  if (texto.includes('recurso_no_disponible')) return 'Esa cancha ya no está disponible.';
  if (texto.includes('transicion_invalida')) return 'Esa reserva ya no se puede confirmar.';
  if (texto.includes('reserva_no_encontrada')) return 'No encontramos esa reserva.';
  if (texto.includes('fuera_de_plazo_cancelacion')) return 'Ya no se puede cancelar: venció el plazo del local.';
  if (texto.includes('estado_no_cancelable')) return 'Esta reserva ya no se puede cancelar.';
  if (texto.includes('fuera_de_plazo_cambio')) return 'Ya no se puede cambiar el horario: venció el plazo del local.';
  if (texto.includes('precio_menor_a_lo_pagado')) return 'Ese horario cuesta menos que lo que ya pagaste. Elegí otro.';
  if (texto.includes('horario_pasado') || texto.includes('fecha_pasada')) return 'Ese horario ya pasó. Elegí otro.';
  if (texto.includes('estado_no_reprogramable')) return 'Esta reserva ya no se puede cambiar de horario.';
  if (texto.includes('duracion_no_permitida')) return 'Esa duración no se vende en esa cancha.';
  if (texto.includes('cliente_bloqueado')) return 'No podemos tomar reservas online en este club para tu cuenta. Comunicate con el local.';
  if (texto.includes('sin_conexion') || texto.includes('Sin conexión')) return 'Sin conexión. Revisá tu internet y probá de nuevo.';
  return 'No pudimos completar la reserva. Probá de nuevo en un momento.';
}

/** Hasta cuándo se puede cambiar el turno: inicio menos cancelacion_horas del local. Null si ya venció. */
export function plazoReprogramar(inicia: Date, cancelacionHoras: number): Date | null {
  const plazo = new Date(inicia.getTime() - cancelacionHoras * 3_600_000);
  return Date.now() < plazo.getTime() ? plazo : null;
}

export function fechaLarga(d: Date, zona: string): string {
  const locale = zona.startsWith('Europe/') ? 'es-ES' : 'es-AR';
  return new Intl.DateTimeFormat(locale, { timeZone: zona, weekday: 'long', day: 'numeric', month: 'long' }).format(d);
}

export function fechaCorta(d: Date, zona: string): string {
  const locale = zona.startsWith('Europe/') ? 'es-ES' : 'es-AR';
  return new Intl.DateTimeFormat(locale, { timeZone: zona, day: '2-digit', month: '2-digit', year: 'numeric' }).format(d);
}

/** Mensaje para copiar y pegar en WhatsApp. Sin emojis; los datos vienen del servidor. */
export function textoWhatsapp(r: { local: string; recurso: string; inicia: Date; direccion: string | null; codigo: string; zona: string }): string {
  return [
    `Hola, reservé en ${r.local}.`,
    `Cancha: ${r.recurso}`,
    `Día: ${fechaLarga(r.inicia, r.zona)}`,
    `Hora: ${horaLocal(r.inicia, r.zona)}`,
    r.direccion ? `Dirección: ${r.direccion}` : null,
    `Código de reserva: ${r.codigo}`,
  ]
    .filter(Boolean)
    .join('\n');
}

