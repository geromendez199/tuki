// Estado de la herramienta Revisión (solo desarrollo web). Las notas viven aparte del escenario:
// sobreviven al restablecimiento y a una recarga.
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { guardar, leer } from '@tuki/core/src/state/storage';

export type Ancho = 360 | 390 | 412 | 'disponible';
export type EstadoNota = 'pendiente' | 'resuelta';

export interface Nota {
  id: string;
  texto: string;
  estado: EstadoNota;
  creadaEn: string;
  pantalla: string;
  escenario: string;
  rol: string;
  ancho: Ancho;
}

interface Contexto {
  ancho: Ancho;
  setAncho: (a: Ancho) => void;
  abierto: boolean;
  setAbierto: (b: boolean) => void;
  notas: Nota[];
  agregarNota: (texto: string, ctx: Omit<Nota, 'id' | 'texto' | 'estado' | 'creadaEn' | 'ancho'> & { ancho: Ancho }) => void;
  alternarNota: (id: string) => void;
  listo: boolean;
}

const CLAVE = 'tuki.revision.notas.v1';
const Ctx = createContext<Contexto | null>(null);

export function RevisionProvider({ children }: { children: React.ReactNode }) {
  const [ancho, setAncho] = useState<Ancho>('disponible');
  const [abierto, setAbierto] = useState(false);
  const [notas, setNotas] = useState<Nota[]>([]);
  const [listo, setListo] = useState(false);

  useEffect(() => {
    let vivo = true;
    leer<Nota[]>(CLAVE, []).then((g) => {
      if (!vivo) return;
      setNotas(Array.isArray(g) ? g : []);
      setListo(true);
    });
    return () => {
      vivo = false;
    };
  }, []);

  useEffect(() => {
    if (listo) guardar(CLAVE, notas);
  }, [notas, listo]);

  const agregarNota = useCallback<Contexto['agregarNota']>((texto, ctx) => {
    const limpio = texto.trim();
    if (!limpio) return;
    setNotas((prev) => [
      {
        id: `NOTA-${String(prev.length + 1).padStart(3, '0')}-${Date.now().toString(36)}`,
        texto: limpio,
        estado: 'pendiente',
        creadaEn: new Date().toISOString(),
        pantalla: ctx.pantalla,
        escenario: ctx.escenario,
        rol: ctx.rol,
        ancho: ctx.ancho,
      },
      ...prev,
    ]);
  }, []);

  const alternarNota = useCallback((id: string) => {
    setNotas((prev) => prev.map((n) => (n.id === id ? { ...n, estado: n.estado === 'pendiente' ? 'resuelta' : 'pendiente' } : n)));
  }, []);

  const value = useMemo<Contexto>(
    () => ({ ancho, setAncho, abierto, setAbierto, notas, agregarNota, alternarNota, listo }),
    [ancho, abierto, notas, agregarNota, alternarNota, listo],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useRevision(): Contexto {
  const v = useContext(Ctx);
  if (!v) throw new Error('useRevision debe usarse dentro de RevisionProvider');
  return v;
}

export function textoMejoras(notas: Nota[]): string {
  const pendientes = notas.filter((n) => n.estado === 'pendiente');
  const lineas = pendientes.map(
    (n, i) =>
      `${i + 1}. ${n.texto}\n   Pantalla: ${n.pantalla} · Escenario: ${n.escenario} · Rol: ${n.rol} · Ancho: ${n.ancho}${n.ancho === 'disponible' ? '' : 'px'}`,
  );
  return [`Mejoras pendientes de Tuki (${pendientes.length})`, '', ...lineas].join('\n');
}
