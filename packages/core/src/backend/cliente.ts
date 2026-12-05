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
