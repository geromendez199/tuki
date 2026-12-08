/**
 * Aviso manual por WhatsApp desde el panel: el equipo toca un botón y se abre wa.me con el mensaje armado.
 * No envía nada por sí mismo: la persona del local revisa el texto y lo manda desde su WhatsApp.
 */

export type DatosAviso = {
  local: string;
  cancha: string;
  /** Instante ISO de inicio del turno. */
  iniciaEn: string;
  zonaHoraria: string;
  estado: 'pendiente' | 'confirmado';
  codigo: string;
  cliente: string;
  /** Seña pendiente ya formateada (por ejemplo "$ 3.000"); null si el turno no pide seña. */
  sena: string | null;
};

/** Sólo dígitos del teléfono; null si no alcanza para un número internacional (con código de país). */
export function telefonoParaWhatsapp(telefono: string | null | undefined): string | null {
  const digitos = (telefono ?? '').replace(/\D/g, '');
  return digitos.length >= 10 && digitos.length <= 15 ? digitos : null;
}

export function mensajeAvisoTurno(d: DatosAviso): string {
  const inicio = new Date(d.iniciaEn);
  const fecha = new Intl.DateTimeFormat('es-AR', { timeZone: d.zonaHoraria, weekday: 'long', day: 'numeric', month: 'long' }).format(inicio);
  const hora = new Intl.DateTimeFormat('es-AR', { timeZone: d.zonaHoraria, hour: '2-digit', minute: '2-digit', hour12: false }).format(inicio);
  const nombre = d.cliente.trim().split(/\s+/)[0] ?? '';
  const saludo = nombre ? `Hola ${nombre}!` : 'Hola!';
  const turno = `${d.cancha}, ${fecha} a las ${hora}`;
  if (d.estado === 'confirmado') {
    return `${saludo} Tu turno en ${d.local} está confirmado: ${turno}. Código ${d.codigo}. Te esperamos.`;
  }
  const sena = d.sena ? ` Para dejarlo firme necesitamos la seña de ${d.sena}, por transferencia o en efectivo en el local.` : '';
  return `${saludo} Te reservamos el turno en ${d.local}: ${turno}. Código ${d.codigo}.${sena} Cuando la recibimos te confirmamos.`;
}

/** Enlace wa.me al teléfono del cliente con el mensaje prearmado, o null si no hay un teléfono utilizable. */
export function enlaceAvisoTurno(telefono: string | null | undefined, datos: DatosAviso): string | null {
  const numero = telefonoParaWhatsapp(telefono);
  return numero ? `https://wa.me/${numero}?text=${encodeURIComponent(mensajeAvisoTurno(datos))}` : null;
}
