'use server';

// Clave temporal de 6 dígitos para una persona (soporte). Solo admin_general; sólo servidor.
// Orden: 1) verifica admin con la sesión de quien llama, 2) registra la auditoría, 3) fija la clave con service_role.
// La clave se devuelve una sola vez a la pantalla y no se guarda en ningún otro lado.
import { randomInt } from 'node:crypto';
import { clienteConSesion } from '@tuki/core/src/backend/cliente';
import { claveServicio, clienteServicio } from '@/lib/cuenta-dni';

export type ResultadoClaveTemporal = { ok: true; clave: string } | { ok: false; mensaje: string };

const TOKEN = /^[A-Za-z0-9._-]{20,4096}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function generarClaveTemporal(accessToken: string, userId: string): Promise<ResultadoClaveTemporal> {
  if (!TOKEN.test(accessToken)) return { ok: false, mensaje: 'Tu sesión venció. Ingresá de nuevo.' };
  if (!UUID.test(userId)) return { ok: false, mensaje: 'Esa persona no es válida. Buscala de nuevo.' };

  const usuario = clienteConSesion(accessToken);
  const { data: esAdmin, error: errorAdmin } = await usuario.rpc('admin_soy_admin_general');
  if (errorAdmin || esAdmin !== true) return { ok: false, mensaje: 'Esta cuenta no tiene acceso a la administración.' };

  const servicio = claveServicio();
  if (!servicio) return { ok: false, mensaje: 'Falta configurar SUPABASE_SERVICE_ROLE_KEY en el servidor. No se generó ninguna clave.' };

  const { error: errorAuditoria } = await usuario.rpc('admin_registrar_clave_temporal', { p_user_id: userId });
  if (errorAuditoria) {
    if (errorAuditoria.message.includes('persona_sin_cuenta')) return { ok: false, mensaje: 'Esa persona todavía no tiene cuenta.' };
    return { ok: false, mensaje: 'No pudimos registrar la acción. No se generó ninguna clave.' };
  }

  const clave = String(randomInt(100000, 1000000));
  const { error: errorClave } = await clienteServicio(servicio).rpc('servidor_definir_clave', { p_user_id: userId, p_clave: clave });
  if (errorClave) return { ok: false, mensaje: 'No pudimos fijar la clave. Probá de nuevo.' };

  return { ok: true, clave };
}
