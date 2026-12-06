'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  cambiarEstadoTurno,
  guardarAjustes,
  guardarTurno as guardarTurnoApi,
  listarTransacciones,
  listarTurnos,
  obtenerAjustes,
  registrarTransaccion as registrarTransaccionApi,
} from '@/lib/api/panel';
import type { Ajustes, EstadoTurno, NuevaTransaccion, NuevoTurno, Transaccion, Turno } from '@/types/panel';

export type Tono = 'ok' | 'error';
export type Carga = 'cargando' | 'listo' | 'error';

type Ctx = {
  turnos: Turno[];
  transacciones: Transaccion[];
  ajustes: Ajustes | null;
  /** Estado de la carga inicial del panel. */
  carga: Carga;
  reintentar: () => void;
  /** Versión de los turnos: cambia con cada escritura para que las vistas vuelvan a consultar. */
  versionTurnos: number;
  guardarTurno: (datos: NuevoTurno & { id?: string }) => Promise<Turno>;
  cambiarEstado: (id: string, estado: EstadoTurno) => Promise<void>;
  registrarTransaccion: (datos: NuevaTransaccion) => Promise<Transaccion>;
  cambiarAjustes: (p: Partial<Ajustes>) => Promise<void>;
  mensaje: { texto: string; tono: Tono } | null;
  avisar: (texto: string, tono?: Tono) => void;
};

const PanelCtx = createContext<Ctx | null>(null);

export function PanelProvider({ children }: { children: ReactNode }) {
  const [turnos, setTurnos] = useState<Turno[]>([]);
  const [transacciones, setTransacciones] = useState<Transaccion[]>([]);
  const [ajustes, setAjustes] = useState<Ajustes | null>(null);
  const [carga, setCarga] = useState<Carga>('cargando');
  const [intento, setIntento] = useState(0);
  const [versionTurnos, setVersionTurnos] = useState(0);
  const [mensaje, setMensaje] = useState<{ texto: string; tono: Tono } | null>(null);
  const temporizador = useRef<ReturnType<typeof setTimeout> | null>(null);

  const avisar = useCallback((texto: string, tono: Tono = 'ok') => {
    setMensaje({ texto, tono });
    if (temporizador.current) clearTimeout(temporizador.current);
    temporizador.current = setTimeout(() => setMensaje(null), tono === 'error' ? 5000 : 3500);
  }, []);

  useEffect(() => () => {
    if (temporizador.current) clearTimeout(temporizador.current);
  }, []);

  // Carga inicial desde la capa de servicios. `intento` permite reintentar tras un error.
  useEffect(() => {
    let vigente = true;
    Promise.all([listarTurnos(), listarTransacciones(), obtenerAjustes()])
      .then(([t, c, a]) => {
        if (!vigente) return;
        setTurnos(t);
        setTransacciones(c);
        setAjustes(a);
        setCarga('listo');
      })
      .catch(() => {
        if (vigente) setCarga('error');
      });
    return () => {
      vigente = false;
    };
  }, [intento]);

  const reintentar = useCallback(() => {
    setCarga('cargando');
    setIntento((n) => n + 1);
  }, []);

  const guardarTurno = useCallback(async (datos: NuevoTurno & { id?: string }) => {
    const guardado = await guardarTurnoApi(datos);
    setTurnos((lista) => (lista.some((t) => t.id === guardado.id) ? lista.map((t) => (t.id === guardado.id ? guardado : t)) : [...lista, guardado]));
    setVersionTurnos((v) => v + 1);
    return guardado;
  }, []);

  const cambiarEstado = useCallback(async (id: string, estado: EstadoTurno) => {
    const actualizado = await cambiarEstadoTurno(id, estado);
    setTurnos((lista) => lista.map((t) => (t.id === actualizado.id ? actualizado : t)));
    setVersionTurnos((v) => v + 1);
  }, []);

  const registrarTransaccion = useCallback(async (datos: NuevaTransaccion) => {
    const nueva = await registrarTransaccionApi(datos);
    setTransacciones((lista) => [nueva, ...lista]);
    return nueva;
  }, []);

  const cambiarAjustes = useCallback(async (p: Partial<Ajustes>) => {
    const nuevos = await guardarAjustes(p);
    setAjustes(nuevos);
  }, []);

  const valor = useMemo<Ctx>(
    () => ({
      turnos,
      transacciones,
      ajustes,
      carga,
      reintentar,
      versionTurnos,
      guardarTurno,
      cambiarEstado,
      registrarTransaccion,
      cambiarAjustes,
      mensaje,
      avisar,
    }),
    [turnos, transacciones, ajustes, carga, reintentar, versionTurnos, guardarTurno, cambiarEstado, registrarTransaccion, cambiarAjustes, mensaje, avisar],
  );
  return <PanelCtx.Provider value={valor}>{children}</PanelCtx.Provider>;
}

export function usePanel(): Ctx {
  const ctx = useContext(PanelCtx);
  if (!ctx) throw new Error('usePanel debe usarse dentro de PanelProvider');
  return ctx;
}
