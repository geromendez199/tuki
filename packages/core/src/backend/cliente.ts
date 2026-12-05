import { createClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';
import { SUPABASE_CLAVE_PUBLICABLE, SUPABASE_URL } from './config';
import { almacenSesion } from './almacenSesion';
import type { Database } from './database.types';

export const supabase = createClient<Database>(SUPABASE_URL, SUPABASE_CLAVE_PUBLICABLE, {
  auth: {
    storage: almacenSesion,
    autoRefreshToken: true,
    persistSession: true,
    // En web el enlace del email vuelve con la sesión en la URL; en nativo no aplica.
    detectSessionInUrl: Platform.OS === 'web',
  },
});

// En nativo, la renovación del token se pausa en segundo plano y se retoma al volver (ahorra batería y red).
if (Platform.OS !== 'web') {
  AppState.addEventListener('change', (estado) => {
    if (estado === 'active') supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}
