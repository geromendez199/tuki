import React, { createContext, useContext, useEffect, useState } from 'react';
import { leer, guardar } from '@tuki/core/src/state/storage';
import { crearSolicitud, type FormularioAlta, type SolicitudAlta } from '@tuki/core/src/domain/alta';

// Solicitudes de alta guardadas en el dispositivo. El envío al servidor llega con la función de alta.
const CLAVE = 'tuki.comercio.altas.v1';

interface AltasCtx {
  altas: SolicitudAlta[];
  listo: boolean;
  enviar: (f: FormularioAlta) => SolicitudAlta;
}

const Ctx = createContext<AltasCtx | null>(null);

export function AltasProvider({ children }: { children: React.ReactNode }) {
  const [altas, setAltas] = useState<SolicitudAlta[]>([]);
  const [listo, setListo] = useState(false);

  useEffect(() => {
    let vivo = true;
    leer<SolicitudAlta[]>(CLAVE, []).then((g) => {
      if (!vivo) return;
      setAltas(Array.isArray(g) ? g : []);
      setListo(true);
    });
    return () => {
      vivo = false;
    };
  }, []);

  useEffect(() => {
    if (listo) guardar(CLAVE, altas);
  }, [altas, listo]);

  const enviar = (f: FormularioAlta): SolicitudAlta => {
    const numero = altas.length + 1;
    const solicitud = crearSolicitud(f, numero, new Date());
    setAltas((prev) => [solicitud, ...prev]);
    return solicitud;
  };

  return <Ctx.Provider value={{ altas, listo, enviar }}>{children}</Ctx.Provider>;
}

export function useAltas(): AltasCtx {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAltas debe usarse dentro de AltasProvider');
  return v;
}
