'use client';

import { useEffect, useState } from 'react';

/**
 * Ejecuta una consulta asincrónica cada vez que cambia `clave`.
 * `cargando` es true mientras la respuesta de la clave actual no llegó, así la UI muestra skeleton sin saltos.
 */
export function useConsulta<T>(consulta: () => Promise<T>, clave: string) {
  const [resultado, setResultado] = useState<{ clave: string; datos: T | null; error: string | null } | null>(null);

  useEffect(() => {
    let vigente = true;
    consulta()
      .then((datos) => {
        if (vigente) setResultado({ clave, datos, error: null });
      })
      .catch((e: unknown) => {
        if (vigente) setResultado({ clave, datos: null, error: e instanceof Error ? e.message : 'No pudimos cargar los datos.' });
      });
    return () => {
      vigente = false;
    };
    // La consulta se identifica por `clave`; la función cambia en cada render y no debe disparar otra vez.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clave]);

  const cargando = resultado?.clave !== clave;
  return { datos: cargando ? null : resultado?.datos ?? null, cargando, error: cargando ? null : resultado?.error ?? null };
}
