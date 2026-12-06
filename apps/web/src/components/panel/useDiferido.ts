'use client';

import { useEffect, useState } from 'react';

/** Devuelve el valor solo cuando deja de cambiar durante `ms`. Evita una consulta por cada tecla. */
export function useDiferido<T>(valor: T, ms: number): T {
  const [diferido, setDiferido] = useState(valor);
  useEffect(() => {
    const id = setTimeout(() => setDiferido(valor), ms);
    return () => clearTimeout(id);
  }, [valor, ms]);
  return diferido;
}
