'use server';

import { redirect } from 'next/navigation';
import { cancelarReserva, confirmarHold, crearHold } from '@tuki/core/src/backend/reservas';
import { mensajeReserva } from '@/lib/reservas-web';

const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const texto = (f: FormData, k: string) => String(f.get(k) ?? '').trim();

/** Crea el hold (7 minutos) con los datos de contacto y pasa a la pantalla de confirmación. */
export async function crearHoldAccion(formData: FormData): Promise<void> {
  const recurso = texto(formData, 'recurso');
  const inicia = texto(formData, 'inicia');
  const nombre = texto(formData, 'nombre');
  const telefono = texto(formData, 'telefono');
  const email = texto(formData, 'email');
  const slug = texto(formData, 'slug');
  const sesion = texto(formData, 'sesion');
  const accessToken = /^[A-Za-z0-9._-]{20,4096}$/.test(sesion) ? sesion : undefined;

  const volver = (error: string) =>
    redirect(`/reservar?recurso=${encodeURIComponent(recurso)}&inicia=${encodeURIComponent(inicia)}&slug=${encodeURIComponent(slug)}&error=${encodeURIComponent(error)}`);

  if (!UUID.test(recurso) || !ISO.test(inicia)) volver('Elegí un horario de nuevo.');
  if (nombre.length < 2) volver('Escribí tu nombre.');
  if (!/^\+?[0-9 ()-]{8,20}$/.test(telefono)) volver('Escribí un WhatsApp válido, con código de área.');
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) volver('Revisá el email.');

  let hold;
  try {
    hold = await crearHold({ recursoId: recurso, iniciaEn: new Date(inicia), nombre, telefono, email: email || undefined, accessToken });
  } catch (e) {
    volver(mensajeReserva(e));
  }
  redirect(`/reservar/${hold!.id}?codigo=${encodeURIComponent(hold!.codigo)}`);
}

/** Confirma el hold vigente. El servidor rechaza si ya venció. */
export async function confirmarHoldAccion(formData: FormData): Promise<void> {
  const bookingId = texto(formData, 'bookingId');
  const codigo = texto(formData, 'codigo');
  if (!UUID.test(bookingId) || !/^[A-Z0-9]{4,12}$/i.test(codigo)) redirect(`/reservar/${bookingId}?codigo=${encodeURIComponent(codigo)}&error=${encodeURIComponent('No encontramos esa reserva.')}`);
  try {
    await confirmarHold(bookingId);
  } catch (e) {
    redirect(`/reservar/${bookingId}?codigo=${encodeURIComponent(codigo)}&error=${encodeURIComponent(mensajeReserva(e))}`);
  }
  redirect(`/reserva/${codigo}?nueva=1`);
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
