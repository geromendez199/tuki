import { useEffect, useState } from 'react';

// Hora actual que se renueva cada minuto, para que "abierto/cerrado" no quede viejo en pantalla.
export function useAhora(intervaloMs = 60_000): Date {
  const [ahora, setAhora] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setAhora(new Date()), intervaloMs);
    return () => clearInterval(id);
  }, [intervaloMs]);
  return ahora;
}
