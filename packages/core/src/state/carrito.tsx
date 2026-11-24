// Carrito y preferencias de cena, guardados en el dispositivo hasta confirmar.
// El identificador de intento solo cambia cuando cambia el carrito: si se corta la red después de confirmar,
// reintentar devuelve el mismo pedido del servidor en lugar de crear otro.
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { guardar, leer } from './storage';
import { CRITERIOS_INICIALES } from '../domain/catalog';
import type { Carrito, CriteriosCena } from '../domain/types';

const CLAVE = 'tuki.carrito.v2';

interface Guardado {
  carrito: Carrito | null;
  intentoId: string | null;
  criterios: CriteriosCena;
}

interface CarritoCtx extends Guardado {
  listo: boolean;
  elegir: (c: Carrito) => void;
  actualizar: (patch: Partial<Carrito>) => void;
  vaciar: () => void;
  setCriterios: (c: CriteriosCena) => void;
}

function nuevoIntento(): string {
  const bytes = new Uint8Array(8);
  try {
    crypto.getRandomValues(bytes);
  } catch {
    for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  return `int-${Date.now().toString(36)}-${Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')}`;
}

const Ctx = createContext<CarritoCtx | null>(null);

export function CarritoProvider({ children }: { children: React.ReactNode }) {
  const [estado, setEstado] = useState<Guardado>({ carrito: null, intentoId: null, criterios: CRITERIOS_INICIALES });
  const [listo, setListo] = useState(false);

  useEffect(() => {
    let vivo = true;
    leer<Guardado | null>(CLAVE, null).then((g) => {
      if (!vivo) return;
      if (g && typeof g === 'object') {
        setEstado({ carrito: g.carrito ?? null, intentoId: g.intentoId ?? null, criterios: { ...CRITERIOS_INICIALES, ...g.criterios } });
      }
      setListo(true);
    });
    return () => {
      vivo = false;
    };
  }, []);

  useEffect(() => {
    if (listo) guardar(CLAVE, estado);
  }, [estado, listo]);

  const elegir = useCallback((c: Carrito) => setEstado((s) => ({ ...s, carrito: c, intentoId: nuevoIntento() })), []);
  const actualizar = useCallback(
    (patch: Partial<Carrito>) =>
      setEstado((s) => (s.carrito ? { ...s, carrito: { ...s.carrito, ...patch }, intentoId: nuevoIntento() } : s)),
    [],
  );
  const vaciar = useCallback(() => setEstado((s) => ({ ...s, carrito: null, intentoId: null })), []);
  const setCriterios = useCallback((criterios: CriteriosCena) => setEstado((s) => ({ ...s, criterios })), []);

  const value = useMemo<CarritoCtx>(
    () => ({ ...estado, listo, elegir, actualizar, vaciar, setCriterios }),
    [estado, listo, elegir, actualizar, vaciar, setCriterios],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCarrito(): CarritoCtx {
  const v = useContext(Ctx);
  if (!v) throw new Error('useCarrito debe usarse dentro de CarritoProvider');
  return v;
}
