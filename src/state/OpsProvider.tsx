import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { estadoInicial } from '../domain/catalog';
import { demoNow } from '../domain/clock';
import { reducir, type Accion } from '../domain/operaciones';
import type { OpsState } from '../domain/types';
import { guardar, leer } from './storage';

const CLAVE = 'tuki.ops.v1';

interface OpsCtx {
  state: OpsState;
  ready: boolean;
  now: Date;
  dispatch: (a: Accion) => void;
}

const Ctx = createContext<OpsCtx | null>(null);

export function OpsProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<OpsState>(() => estadoInicial('cena'));
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let vivo = true;
    leer<OpsState | null>(CLAVE, null).then((g) => {
      if (!vivo) return;
      if (g && Array.isArray(g.pedidos) && Array.isArray(g.casos)) {
        setState({ ...estadoInicial('cena'), ...g });
      }
      setReady(true);
    });
    return () => {
      vivo = false;
    };
  }, []);

  useEffect(() => {
    if (ready) guardar(CLAVE, state);
  }, [state, ready]);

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
