import { randomBytes } from 'node:crypto';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { SUPABASE_CLAVE_PUBLICABLE, SUPABASE_URL } from '@tuki/core/src/backend/config';
import { clasificarDocumento, normalizarDocumento } from '@tuki/core/src/domain/documento';

// Ingreso por DNI y clave de 6 dígitos. Sólo servidor.
// La clave de la persona nunca es la contraseña de Auth: Auth recibe una contraseña aleatoria que
// se cambia en cada ingreso correcto, se usa una sola vez para abrir la sesión y se descarta.
// La clave de 6 dígitos se verifica en servidor_verificar_clave (service_role), con el conteo de fallos.

export const DOMINIO_CUENTAS = 'cuentas.tuki-app.com.ar';

export function emailDeDni(dni: string) {
  return `dni-${dni.toLowerCase()}@${DOMINIO_CUENTAS}`;
}

// DNI argentino, DNI español o NIE. Devuelve el documento normalizado (mayúsculas, sin puntos ni espacios) o null.
export function validarDni(valor: unknown): string | null {
  if (typeof valor !== 'string') return null;
  return clasificarDocumento(normalizarDocumento(valor))?.valor ?? null;
}

export function validarClave(valor: unknown): string | null {
  return typeof valor === 'string' && /^[0-9]{6}$/.test(valor) ? valor : null;
}

export function validarNombre(valor: unknown): string | null {
  const t = typeof valor === 'string' ? valor.trim() : '';
  return t.length >= 1 && t.length <= 60 ? t : null;
}

export function claveServicio(): string | null {
  return process.env.SUPABASE_SERVICE_ROLE_KEY ?? null;
}

export function clienteServicio(servicio: string): SupabaseClient {
  return createClient(SUPABASE_URL, servicio, { auth: { persistSession: false, autoRefreshToken: false } });
}

export type SesionTokens = { access_token: string; refresh_token: string; expires_at?: number };

// Abre sesión para una cuenta cuya clave ya fue verificada. Devuelve los tokens y descarta la contraseña.
export async function abrirSesion(db: SupabaseClient, userId: string): Promise<{ ok: true; sesion: SesionTokens } | { ok: false }> {
  const password = randomBytes(32).toString('base64url');
  const { data: actual, error: errorUsuario } = await db.auth.admin.getUserById(userId);
  if (errorUsuario || !actual.user?.email) return { ok: false };

  const { error: errorCambio } = await db.auth.admin.updateUserById(userId, { password });
  if (errorCambio) return { ok: false };

  const publico = createClient(SUPABASE_URL, SUPABASE_CLAVE_PUBLICABLE, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await publico.auth.signInWithPassword({ email: actual.user.email, password });
  if (error || !data.session) return { ok: false };

  return {
    ok: true,
    sesion: { access_token: data.session.access_token, refresh_token: data.session.refresh_token, expires_at: data.session.expires_at },
  };
}
