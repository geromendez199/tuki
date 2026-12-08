'use server';

import { normalizarTelefono } from '@tuki/core/src/domain/telefono';
import { redirect } from 'next/navigation';
import { cancelarReserva, confirmarHold, crearHold, reprogramarReserva } from '@tuki/core/src/backend/reservas';
import { mensajeReserva } from '@/lib/reservas-web';

const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const texto = (f: FormData, k: string) => String(f.get(k) ?? '').trim();

/**
 * Paso 4 del flujo: con los datos de contacto, bloquea el turno y lo confirma en el mismo envío.
 * El hold dura 7 minutos en el servidor; si la confirmación falla, el turno vuelve a quedar libre solo.
 * Si el local pide seña, la reserva queda "pendiente de seña" y el comprobante lo dice.
 */
export async function reservarAccion(formData: FormData): Promise<void> {
  const recurso = texto(formData, 'recurso');
  const inicia = texto(formData, 'inicia');
  const nombre = texto(formData, 'nombre');
  const telefonoCrudo = texto(formData, 'telefono');
  // La base guarda "+" y 8 a 15 dígitos: se limpian espacios, guiones y paréntesis antes de validar.
  const telefono = normalizarTelefono(telefonoCrudo) ?? '';
  const email = texto(formData, 'email');
  const slug = texto(formData, 'slug');
  const sesion = texto(formData, 'sesion');
  const accessToken = /^[A-Za-z0-9._-]{20,4096}$/.test(sesion) ? sesion : undefined;
  // Duración opcional (minutos). El servidor valida que la cancha la venda; si no, rechaza la reserva.
  const duracionTexto = texto(formData, 'duracion');
  const duracion = /^\d{2,3}$/.test(duracionTexto) ? Number(duracionTexto) : undefined;

  const volver = (error: string): never =>
    redirect(`/reservar/turno?recurso=${encodeURIComponent(recurso)}&inicia=${encodeURIComponent(inicia)}&slug=${encodeURIComponent(slug)}${duracion ? `&duracion=${duracion}` : ''}&error=${encodeURIComponent(error)}`);

  if (!UUID.test(recurso) || !ISO.test(inicia)) volver('Elegí un horario de nuevo.');
  if (nombre.length < 2) volver('Escribí tu nombre.');
  if (!telefono) volver('Escribí un WhatsApp válido, con código de área.');
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) volver('Revisá el email.');

  let codigo: string;
  try {
    const hold = await crearHold({ recursoId: recurso, iniciaEn: new Date(inicia), nombre, telefono, email: email || undefined, accessToken, duracionMinutos: duracion });
    await confirmarHold(hold.id, accessToken);
    codigo = hold.codigo;
  } catch (e) {
    volver(mensajeReserva(e));
  }
  redirect(`/reserva/${encodeURIComponent(codigo!)}?nueva=1`);
}

/** Cancelación por código, sin cuenta. El servidor valida plazo y estado. */
export async function cancelarAccion(formData: FormData): Promise<void> {
  const codigo = texto(formData, 'codigo');
  try {
    await cancelarReserva({ codigo, motivo: 'cancelada por el cliente' });
  } catch (e) {
    redirect(`/reserva/${codigo}?error=${encodeURIComponent(mensajeReserva(e))}`);
  }
  redirect(`/reserva/${codigo}?cancelada=1`);
}

/** Reprogramar por código: el servidor valida plazo, horario libre, precio y lo ya pagado. */
export async function reprogramarAccion(formData: FormData): Promise<void> {
  const codigo = texto(formData, 'codigo');
  const inicia = texto(formData, 'inicia');
  const recurso = texto(formData, 'recurso');
  if (!ISO.test(inicia) || (recurso && !UUID.test(recurso))) {
    redirect(`/reserva/${encodeURIComponent(codigo)}?error=${encodeURIComponent('Elegí un horario de nuevo.')}`);
  }
  try {
    await reprogramarReserva({ codigo, inicia: new Date(inicia), recursoId: recurso || undefined });
  } catch (e) {
    redirect(`/reserva/${encodeURIComponent(codigo)}?error=${encodeURIComponent(mensajeReserva(e))}`);
  }
  redirect(`/reserva/${encodeURIComponent(codigo)}?reprogramada=1`);
}
