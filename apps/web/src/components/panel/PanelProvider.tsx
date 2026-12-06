'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AJUSTES_EJEMPLO, TRANSACCIONES_EJEMPLO, TURNOS_EJEMPLO, type Ajustes, type EstadoTurno, type Transaccion, type Turno } from './datos';

type Ctx = {
  turnos: Turno[];
  transacciones: Transaccion[];
  registrarTransaccion: (t: Transaccion) => void;
  ajustes: Ajustes;
  cambiarEstado: (id: string, estado: EstadoTurno) => void;
  guardarTurno: (t: Turno) => void;
  nuevoId: () => string;
  cambiarAjustes: (p: Partial<Ajustes>) => void;
  mensaje: string | null;
  avisar: (texto: string) => void;
};

const PanelCtx = createContext<Ctx | null>(null);

export function PanelProvider({ children }: { children: ReactNode }) {
  const [turnos, setTurnos] = useState<Turno[]>(TURNOS_EJEMPLO);
  const [transacciones, setTransacciones] = useState<Transaccion[]>(TRANSACCIONES_EJEMPLO);
  const [ajustes, setAjustesState] = useState<Ajustes>(AJUSTES_EJEMPLO);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const contador = useRef(100);
  const temporizador = useRef<ReturnType<typeof setTimeout> | null>(null);

  const avisar = useCallback((texto: string) => {
    setMensaje(texto);
    if (temporizador.current) clearTimeout(temporizador.current);
    temporizador.current = setTimeout(() => setMensaje(null), 3500);
  }, []);

  useEffect(() => () => {
    if (temporizador.current) clearTimeout(temporizador.current);
  }, []);

  const cambiarEstado = useCallback((id: string, estado: EstadoTurno) => {
    setTurnos((lista) => lista.map((t) => (t.id === id ? { ...t, estado } : t)));
  }, []);

  const guardarTurno = useCallback((t: Turno) => {
    setTurnos((lista) => (lista.some((x) => x.id === t.id) ? lista.map((x) => (x.id === t.id ? t : x)) : [...lista, t]));
  }, []);

  const registrarTransaccion = useCallback((t: Transaccion) => {
    setTransacciones((lista) => [t, ...lista]);
  }, []);

  const nuevoId = useCallback(() => {
    contador.current += 1;
    return `n${contador.current}`;
  }, []);

  const cambiarAjustes = useCallback((p: Partial<Ajustes>) => {
    setAjustesState((a) => ({ ...a, ...p }));
  }, []);

  const valor = useMemo(
    () => ({ turnos, transacciones, registrarTransaccion, ajustes, cambiarEstado, guardarTurno, nuevoId, cambiarAjustes, mensaje, avisar }),
    [turnos, transacciones, registrarTransaccion, ajustes, cambiarEstado, guardarTurno, nuevoId, cambiarAjustes, mensaje, avisar],
  );
  return <PanelCtx.Provider value={valor}>{children}</PanelCtx.Provider>;
}

export function usePanel(): Ctx {
  const ctx = useContext(PanelCtx);
  if (!ctx) throw new Error('usePanel debe usarse dentro de PanelProvider');
  return ctx;
}
