'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  cambiarEstadoTurno,
  crearTurno as crearTurnoApi,
  haySesion,
  listarLocales,
  listarMovimientos,
  listarTurnos,
  obtenerFicha,
  registrarMovimiento as registrarMovimientoApi,
  registrarSena as registrarSenaApi,
  type EstadoDestino,
} from '@/lib/api/panel';
import { fechaLocal } from '@/lib/publico';
import type { FichaLocal, Local, MedioCobro, Movimiento, NuevoMovimiento, NuevoTurno, Turno } from '@/types/panel';

export type Tono = 'ok' | 'aviso' | 'error';
/** Estado del acceso y de la carga inicial del panel. */
export type Carga = 'cargando' | 'sin_sesion' | 'sin_local' | 'listo' | 'error';

type Datos = { ficha: FichaLocal; hoy: string; turnos: Turno[]; movimientos: Movimiento[] };

type Ctx = {
  carga: Carga;
  reintentar: () => void;
  locales: Local[];
  local: Local | null;
  elegirLocal: (id: string) => void;
  ficha: FichaLocal | null;
  /** Fecha de hoy (YYYY-MM-DD) en la zona horaria del local. */
  hoy: string;
  /** Turnos de hoy. Otras fechas las consulta la vista de turnos. */
  turnos: Turno[];
  /** Movimientos de caja de hoy. */
  movimientos: Movimiento[];
  /** Cambia con cada escritura de turnos para que las vistas vuelvan a consultar. */
  versionTurnos: number;
  crearTurno: (datos: NuevoTurno) => Promise<Turno>;
  /** Vuelve a consultar la agenda y los turnos de hoy tras una escritura hecha fuera del provider (turnos fijos). */
  refrescarTurnos: () => void;
  cambiarEstado: (turno: Turno, estado: EstadoDestino) => Promise<Turno>;
  registrarSena: (turno: Turno, medio: MedioCobro) => Promise<Turno>;
  registrarMovimiento: (datos: NuevoMovimiento) => Promise<Movimiento>;
  mensaje: { texto: string; tono: Tono } | null;
  avisar: (texto: string, tono?: Tono) => void;
};

const PanelCtx = createContext<Ctx | null>(null);

export function PanelProvider({ children }: { children: ReactNode }) {
  const [carga, setCarga] = useState<Carga>('cargando');
  const [locales, setLocales] = useState<Local[]>([]);
  // Modo soporte: /panel?local=<id> abre ese local (solo lo permite la base si la persona es titular o admin_general).
  const [localId, setLocalId] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    const q = new URLSearchParams(window.location.search).get('local');
    return q && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(q) ? q : null;
  });
  const [datos, setDatos] = useState<Datos | null>(null);
  const [intento, setIntento] = useState(0);
  const [versionTurnos, setVersionTurnos] = useState(0);
  const [mensaje, setMensaje] = useState<{ texto: string; tono: Tono } | null>(null);
  const temporizador = useRef<ReturnType<typeof setTimeout> | null>(null);

  const avisar = useCallback((texto: string, tono: Tono = 'ok') => {
    setMensaje({ texto, tono });
    if (temporizador.current) clearTimeout(temporizador.current);
    temporizador.current = setTimeout(() => setMensaje(null), tono === 'ok' ? 3500 : 5000);
  }, []);

  useEffect(() => () => {
    if (temporizador.current) clearTimeout(temporizador.current);
  }, []);

  // Carga: sesión → locales de la persona → ficha, turnos y caja de hoy del local elegido.
  useEffect(() => {
    let vigente = true;
    (async () => {
      if (!(await haySesion())) return { carga: 'sin_sesion' as const };
      const lista = await listarLocales();
      if (lista.length === 0) return { carga: 'sin_local' as const };
      const elegido = lista.find((l) => l.id === localId) ?? lista[0]!;
      const ficha = await obtenerFicha(elegido.id);
      const hoy = fechaLocal(ficha.zonaHoraria);
      const [turnos, movimientos] = await Promise.all([listarTurnos(ficha, hoy), listarMovimientos(ficha, hoy)]);
      return { carga: 'listo' as const, lista, elegido, datos: { ficha, hoy, turnos, movimientos } };
    })()
      .then((r) => {
        if (!vigente) return;
        if (r.carga === 'listo') {
          setLocales(r.lista);
          setDatos(r.datos);
        }
        setCarga(r.carga);
      })
      .catch(() => {
        if (vigente) setCarga('error');
      });
    return () => {
      vigente = false;
    };
  }, [intento, localId]);

  const reintentar = useCallback(() => {
    setCarga('cargando');
    setIntento((n) => n + 1);
  }, []);

  const elegirLocal = useCallback((id: string) => {
    setCarga('cargando');
    setLocalId(id);
  }, []);

  const ficha = datos?.ficha ?? null;
  const hoy = datos?.hoy ?? '';

  // Refleja un turno escrito en la lista de hoy (si es de hoy) y avisa a las vistas que consultan otras fechas.
  const reflejar = useCallback((t: Turno, esNuevo: boolean) => {
    setDatos((d) => {
      if (!d) return d;
      const esDeHoy = fechaLocalDe(t.iniciaEn, d.ficha.zonaHoraria) === d.hoy;
      const existe = d.turnos.some((x) => x.id === t.id);
      if (!esDeHoy && !existe) return d;
      const turnos = existe ? d.turnos.map((x) => (x.id === t.id ? t : x)) : esNuevo ? [...d.turnos, t] : d.turnos;
      return { ...d, turnos: [...turnos].sort((a, b) => a.iniciaEn.localeCompare(b.iniciaEn) || a.cancha.localeCompare(b.cancha)) };
    });
    setVersionTurnos((v) => v + 1);
  }, []);

  const crearTurno = useCallback(
    async (nuevo: NuevoTurno) => {
      if (!ficha) throw new Error('Panel sin local cargado');
      const t = await crearTurnoApi(ficha, nuevo);
      reflejar(t, true);
      return t;
    },
    [ficha, reflejar],
  );

  const refrescarTurnos = useCallback(() => setVersionTurnos((v) => v + 1), []);

  const cambiarEstado = useCallback(
    async (turno: Turno, estado: EstadoDestino) => {
      if (!ficha) throw new Error('Panel sin local cargado');
      const t = await cambiarEstadoTurno(ficha, turno, estado);
      reflejar(t, false);
      return t;
    },
    [ficha, reflejar],
  );

  const registrarSena = useCallback(
    async (turno: Turno, medio: MedioCobro) => {
      if (!ficha) throw new Error('Panel sin local cargado');
      const t = await registrarSenaApi(ficha, turno, medio);
      reflejar(t, false);
      return t;
    },
    [ficha, reflejar],
  );

  const registrarMovimiento = useCallback(
    async (nuevo: NuevoMovimiento) => {
      if (!ficha || !datos) throw new Error('Panel sin local cargado');
      const cliente = nuevo.turnoId ? datos.turnos.find((t) => t.id === nuevo.turnoId)?.cliente : null;
      const m = await registrarMovimientoApi(ficha, nuevo, cliente);
      setDatos((d) => (d ? { ...d, movimientos: [m, ...d.movimientos] } : d));
      return m;
    },
    [ficha, datos],
  );

  const valor = useMemo<Ctx>(
    () => ({
      carga,
      reintentar,
      locales,
      local: locales.find((l) => l.id === datos?.ficha.id) ?? null,
      elegirLocal,
      ficha,
      hoy,
      turnos: datos?.turnos ?? [],
      movimientos: datos?.movimientos ?? [],
      versionTurnos,
      crearTurno,
      refrescarTurnos,
      cambiarEstado,
      registrarSena,
      registrarMovimiento,
      mensaje,
      avisar,
    }),
    [carga, reintentar, locales, elegirLocal, ficha, hoy, datos, versionTurnos, crearTurno, refrescarTurnos, cambiarEstado, registrarSena, registrarMovimiento, mensaje, avisar],
  );
  return <PanelCtx.Provider value={valor}>{children}</PanelCtx.Provider>;
}

function fechaLocalDe(iso: string, zona: string): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: zona, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(iso));
}

export function usePanel(): Ctx {
  const ctx = useContext(PanelCtx);
  if (!ctx) throw new Error('usePanel debe usarse dentro de PanelProvider');
  return ctx;
}
