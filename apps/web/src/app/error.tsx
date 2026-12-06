'use client';

import Link from 'next/link';
import { Logo } from '@/components/Logo';

// Error de una ruta. No muestra el mensaje técnico: la causa queda en los registros del servidor.
export default function ErrorDeRuta({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-10 px-4 py-16 text-center">
      <Logo />
      <div className="flex max-w-md flex-col items-center gap-4">
        <p className="text-sm font-semibold text-texto-2">Algo salió mal</p>
        <h1 className="text-[2.5rem] leading-[1.05] font-bold tracking-[-0.03em] text-balance text-texto sm:text-5xl">
          No pudimos mostrar esta página.
        </h1>
        <p className="text-base leading-relaxed text-texto-2">Probá de nuevo. Si sigue igual, volvé en unos minutos.</p>
      </div>
      <div className="mx-auto flex w-full max-w-xs flex-col items-stretch justify-center gap-3 sm:max-w-none sm:flex-row sm:items-center">
        <button type="button" onClick={reset} className="inline-flex min-h-12 items-center justify-center rounded-full bg-marca px-6 text-base font-semibold text-sobre-marca transition-[transform,background-color] duration-300 hover:bg-marca/90 active:scale-[0.98]">
          Probar de nuevo
        </button>
        <Link href="/" className="inline-flex min-h-12 items-center justify-center rounded-full border border-control-borde px-6 text-base font-semibold text-texto transition-colors duration-300 hover:bg-marca-suave">
          Volver al inicio
        </Link>
      </div>
    </main>
  );
}
