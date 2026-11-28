// Enlace de un medio de contacto: llamada, WhatsApp o sitio web.
import type { Contacto } from './types';

export function enlaceContacto(c: Contacto): string {
  if (c.tipo === 'telefono') return `tel:${c.valor.replace(/\s/g, '')}`;
  if (c.tipo === 'whatsapp') return `https://wa.me/${c.valor.replace(/\D/g, '')}`;
  return c.valor;
}

/** WhatsApp con el mensaje ya escrito: la persona lo revisa y lo envía desde su teléfono. */
export function enlaceWhatsappConTexto(numero: string, texto: string): string {
  return `https://wa.me/${numero.replace(/\D/g, '')}?text=${encodeURIComponent(texto)}`;
}

/** Mensaje para avisarle al negocio un turno reservado en Tuki. */
export function mensajeTurno(t: { quien?: string | null; servicio: string; dia: string; hora: string }): string {
  const saludo = t.quien ? `Hola, soy ${t.quien}.` : 'Hola.';
  return `${saludo} Reservé un turno por Tuki: ${t.servicio}, el ${t.dia} a las ${t.hora}. ¿Me confirmás? Gracias.`;
}

/** Mensaje para consultar un servicio a un negocio que no toma turnos online. */
export function mensajeConsulta(servicio: string): string {
  return `Hola, vi en Tuki el servicio de ${servicio} y quería consultar disponibilidad y precio. ¡Gracias!`;
}
