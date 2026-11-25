// Enlace de un medio de contacto: llamada, WhatsApp o sitio web.
import type { Contacto } from './types';

export function enlaceContacto(c: Contacto): string {
  if (c.tipo === 'telefono') return `tel:${c.valor.replace(/\s/g, '')}`;
  if (c.tipo === 'whatsapp') return `https://wa.me/${c.valor.replace(/\D/g, '')}`;
  return c.valor;
}
