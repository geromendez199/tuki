'use client';

import './globals.css';

// Error del layout raíz: reemplaza todo el documento, así que define <html> y <body> por sí mismo.
export default function ErrorGlobal({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="es-AR">
      <body className="min-h-dvh antialiased">
        <main className="flex min-h-dvh flex-col items-center justify-center gap-10 px-4 py-16 text-center">
          <div className="flex max-w-md flex-col items-center gap-4">
            <p className="text-sm font-semibold text-texto-2">Algo salió mal</p>
            <h1 className="text-[2.5rem] leading-[1.05] font-bold tracking-[-0.03em] text-balance text-texto sm:text-5xl">
              No pudimos cargar Tuki.
            </h1>
            <p className="text-base leading-relaxed text-texto-2">Probá de nuevo en un momento.</p>
          </div>
          <button type="button" onClick={reset} className="inline-flex min-h-12 items-center justify-center rounded-full bg-marca px-6 text-base font-semibold text-sobre-marca transition-[transform,background-color] duration-300 hover:bg-marca/90 active:scale-[0.98]">
            Probar de nuevo
          </button>
        </main>
      </body>
    </html>
  );
}
