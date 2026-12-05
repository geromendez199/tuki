'use client';

import { useEffect, useState } from 'react';

// El instante de vencimiento viene del servidor. El reloj del navegador solo muestra la cuenta regresiva.
export function ContadorHold({ expiraEn }: { expiraEn: string }) {
  const fin = new Date(expiraEn).getTime();
  const [ahora, setAhora] = useState<number | null>(null);

  useEffect(() => {
    setAhora(Date.now());
    const id = setInterval(() => setAhora(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  if (ahora === null) return <p className="text-base text-texto-2" aria-live="polite">Calculando tiempo restante…</p>;
  const resta = Math.max(0, Math.floor((fin - ahora) / 1000));
  const mm = String(Math.floor(resta / 60)).padStart(2, '0');
  const ss = String(resta % 60).padStart(2, '0');
  return (
    <p className="text-base text-texto" aria-live="off">
      Tiempo para confirmar: <span className="font-semibold tabular-nums">{mm}:{ss}</span>
    </p>
  );
}
