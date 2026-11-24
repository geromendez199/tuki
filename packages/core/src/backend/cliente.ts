import { createClient, processLock } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';
import { SUPABASE_CLAVE_PUBLICABLE, SUPABASE_URL } from './config';
import { almacenSesion } from './almacenSesion';

export const supabase = createClient(SUPABASE_URL, SUPABASE_CLAVE_PUBLICABLE, {
  auth: {
    storage: almacenSesion,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
    lock: processLock,
  },
});

// En nativo, la renovación del token se pausa en segundo plano y se retoma al volver (ahorra batería y red).
if (Platform.OS !== 'web') {
  AppState.addEventListener('change', (estado) => {
    if (estado === 'active') supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}
