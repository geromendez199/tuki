// Sesión de la persona. Se inicia sin cuenta (sesión anónima de Supabase) para poder pedir sin registrarse.
// Si el servidor no lo permite, el estado lo dice con honestidad: no se inventa una sesión local.
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { supabase } from './cliente';
import { aErrorTuki, type ErrorTuki } from './errores';

export type EstadoSesion =
  | { tipo: 'cargando' }
  | { tipo: 'lista'; userId: string }
  | { tipo: 'sin_sesion'; error: ErrorTuki };

interface SesionCtx {
  estado: EstadoSesion;
  userId: string | null;
  reintentar: () => void;
}

const Ctx = createContext<SesionCtx | null>(null);

export function SesionProvider({ children }: { children: React.ReactNode }) {
  const [estado, setEstado] = useState<EstadoSesion>({ tipo: 'cargando' });
  const enCurso = useRef(false);

  const iniciar = useCallback(async () => {
    if (enCurso.current) return;
    enCurso.current = true;
    setEstado({ tipo: 'cargando' });
    try {
      const { data, error } = await supabase.auth.getSession();
      if (error) throw error;
      if (data.session) {
        setEstado({ tipo: 'lista', userId: data.session.user.id });
        return;
      }
      const r = await supabase.auth.signInAnonymously();
      if (r.error) throw r.error;
      if (!r.data.user) throw new Error('Sesión vacía');
      setEstado({ tipo: 'lista', userId: r.data.user.id });
    } catch (e) {
      setEstado({ tipo: 'sin_sesion', error: aErrorTuki(e) });
    } finally {
      enCurso.current = false;
    }
  }, []);

  useEffect(() => {
    iniciar();
    const { data } = supabase.auth.onAuthStateChange((evento, session) => {
      if (session) setEstado({ tipo: 'lista', userId: session.user.id });
      // Al cerrar sesión se abre una sesión anónima nueva: la app sigue usable sin cuenta.
      else if (evento === 'SIGNED_OUT') setTimeout(iniciar, 0);
    });
    return () => data.subscription.unsubscribe();
  }, [iniciar]);

  const value = useMemo<SesionCtx>(
    () => ({ estado, userId: estado.tipo === 'lista' ? estado.userId : null, reintentar: iniciar }),
    [estado, iniciar],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSesion(): SesionCtx {
  const v = useContext(Ctx);
  if (!v) throw new Error('useSesion debe usarse dentro de SesionProvider');
  return v;
}
