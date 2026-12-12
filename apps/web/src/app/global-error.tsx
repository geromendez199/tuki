'use client';

import './globals.css';
import { Ilustracion } from '@/components/cartel/Ilustracion';

// Error del layout raíz: reemplaza todo el documento, así que define <html> y <body> por sí mismo.
// Sin next/link ni next/image (puede faltar el resto de la app): enlace común y botón del kit.
export default function ErrorGlobal({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="es-AR">
      <body className="min-h-dvh antialiased">
        <main className="flex min-h-dvh w-full flex-col bg-bloque text-sobre-bloque">
          <div className="mx-auto grid w-full max-w-(--tuki-ancho-escritorio) flex-1 content-center items-center gap-10 px-4 py-12 sm:px-6 md:grid-cols-[minmax(0,1fr)_minmax(0,20rem)] lg:px-8">
            <Ilustracion tipo="error" className="w-40 max-w-full text-sobre-bloque sm:w-56 md:order-2 md:w-full" />
            <div className="flex flex-col gap-4">
              <p className="text-sm font-semibold text-bloque-acento">Algo salió mal</p>
              <h1 className="text-2xl leading-tight font-extrabold tracking-tight text-balance sm:text-[2.5rem] sm:leading-[1.05]">No pudimos cargar Tuki.</h1>
              <p className="max-w-prose text-base text-sobre-bloque-2">Probá de nuevo en un momento.</p>
              <div className="mt-2 flex flex-wrap gap-3">
                <button type="button" onClick={reset} className="ct-boton ct-boton--acento ct-boton--sombra">Probar de nuevo</button>
                {/* Recarga completa a propósito: el layout raíz falló y la navegación del cliente puede estar rota. */}
                {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
                <a href="/" className="ct-boton ct-boton--inverso">Volver al inicio</a>
              </div>
            </div>
          </div>
        </main>
      </body>
    </html>
  );
}
