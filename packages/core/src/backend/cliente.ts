import { createClient } from '@supabase/supabase-js';
import { SUPABASE_CLAVE_PUBLICABLE, SUPABASE_URL } from './config';
import type { Database } from './database.types';

// Cliente web. En el servidor (Server Components, Route Handlers) no hay almacenamiento de sesión:
// las páginas que necesitan sesión la leen de las cookies en su propio contexto.
export const supabase = createClient<Database>(SUPABASE_URL, SUPABASE_CLAVE_PUBLICABLE, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    // El enlace del email (confirmación, recuperación) vuelve con la sesión en la URL.
    detectSessionInUrl: true,
  },
});

/** Cliente de servidor con la sesión de una persona: las RPC ven su identidad (auth.uid()). Sin persistencia. */
export function clienteConSesion(accessToken: string) {
  return createClient<Database>(SUPABASE_URL, SUPABASE_CLAVE_PUBLICABLE, {
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
