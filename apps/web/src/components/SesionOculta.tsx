'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@tuki/core/src/backend/cliente';

/** Campo oculto con el token de la sesión del navegador. El servidor lo usa para que la reserva quede a nombre de la persona. */
export function SesionOculta() {
  const [token, setToken] = useState('');
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setToken(data.session?.access_token ?? ''));
  }, []);
  return <input type="hidden" name="sesion" value={token} />;
}
