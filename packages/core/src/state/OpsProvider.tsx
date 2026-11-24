import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { estadoInicial } from '../domain/catalog';
import { demoNow } from '../domain/clock';
import { reducir, type Accion } from '../domain/operaciones';
import type { OpsState } from '../domain/types';
import { guardar, leer } from './storage';

interface OpsCtx {
  state: OpsState;
  ready: boolean;
  now: Date;
  dispatch: (a: Accion) => void;
}

const Ctx = createContext<OpsCtx | null>(null);

interface Opciones {
  children: React.ReactNode;
  // Cada app usa su propia clave: el vecino y el comercio no comparten almacenamiento local.
  clave?: string;
  inicial?: () => OpsState;
}

export function OpsProvider({ children, clave = 'tuki.ops.v1', inicial }: Opciones) {
  const [state, setState] = useState<OpsState>(() => (inicial ? inicial() : estadoInicial('cena')));
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let vivo = true;
    leer<OpsState | null>(clave, null).then((g) => {
      if (!vivo) return;
      if (g && Array.isArray(g.pedidos) && Array.isArray(g.casos)) {
        setState({ ...(inicial ? inicial() : estadoInicial('cena')), ...g });
      }
      setReady(true);
    });
    return () => {
      vivo = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clave]);

  useEffect(() => {
    if (ready) guardar(clave, state);
  }, [state, ready, clave]);

  const dispatch = useCallback((a: Accion) => setState((prev) => reducir(prev, a)), []);

  const value = useMemo<OpsCtx>(
    () => ({ state, ready, now: demoNow(state.clockOffset), dispatch }),
    [state, ready, dispatch],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useOps(): OpsCtx {
  const v = useContext(Ctx);
  if (!v) throw new Error('useOps debe usarse dentro de OpsProvider');
  return v;
}
