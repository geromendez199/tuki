'use client';

import { useEffect, useState } from 'react';

// El instante de vencimiento viene del servidor. El reloj del navegador solo muestra la cuenta regresiva.
export function ContadorHold({ expiraEn }: { expiraEn: string }) {
  const fin = new Date(expiraEn).getTime();
  const [ahora, setAhora] = useState<number | null>(null);

  useEffect(() => {
    const tick = () => setAhora(Date.now());
    const primero = setTimeout(tick, 0);
    const id = setInterval(tick, 1000);
    return () => {
      clearTimeout(primero);
      clearInterval(id);
    };
  }, []);

  if (ahora === null) {
    return (
      <div className="flex flex-col gap-2 rounded-sm bg-bloque p-5 text-sobre-bloque sm:p-6" aria-live="polite">
        <p className="text-base">Calculando tiempo restante…</p>
      </div>
    );
  }
  const resta = Math.max(0, Math.floor((fin - ahora) / 1000));
  const mm = String(Math.floor(resta / 60)).padStart(2, '0');
  const ss = String(resta % 60).padStart(2, '0');
  const pocoTiempo = resta > 0 && resta <= 60;
  return (
    <div className="flex flex-col gap-2 rounded-sm bg-bloque p-5 text-sobre-bloque sm:p-6" aria-live="off">
      <p className="text-sm font-semibold">Tiempo para confirmar</p>
      <p className="text-[2.5rem] leading-none font-extrabold tabular-nums text-acento sm:text-5xl">
        {mm}:{ss}
      </p>
      <p className="text-sm">
        {resta === 0 ? 'El tiempo se venció.' : pocoTiempo ? 'Queda poco tiempo.' : 'Si no confirmás, el turno vuelve a quedar libre.'}
      </p>
    </div>
  );
}
