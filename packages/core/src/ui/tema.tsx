// Tema claro/oscuro según el sistema. Los componentes leen los colores con useTema().
import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { AccessibilityInfo, useColorScheme } from 'react-native';
import { claro, oscuro, type Colores } from './tokens';

interface TemaCtx {
  c: Colores;
  oscuro: boolean;
  movimientoReducido: boolean;
}

const Ctx = createContext<TemaCtx>({ c: claro, oscuro: false, movimientoReducido: false });

export function TemaProvider({ children }: { children: React.ReactNode }) {
  const esquema = useColorScheme();
  const [movimientoReducido, setMovimientoReducido] = useState(false);

  useEffect(() => {
    let vivo = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((v) => vivo && setMovimientoReducido(v))
      .catch(() => undefined);
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setMovimientoReducido);
    return () => {
      vivo = false;
      sub.remove();
    };
  }, []);

  const value = useMemo<TemaCtx>(
    () => ({ c: esquema === 'dark' ? oscuro : claro, oscuro: esquema === 'dark', movimientoReducido }),
    [esquema, movimientoReducido],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useTema(): TemaCtx {
  return useContext(Ctx);
}
