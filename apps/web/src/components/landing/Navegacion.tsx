'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Icono } from '@/components/Icon';
import { Logo } from '@/components/Logo';

const ENLACES = [
  { href: '#como-funciona', texto: 'Cómo funciona' },
  { href: '#preguntas', texto: 'Preguntas' },
  { href: '/explorar', texto: 'Turnos' },
  { href: '/torneos', texto: 'Torneos' },
] as const;

const enlace =
  'inline-flex min-h-12 items-center rounded-full px-4 text-base font-medium text-texto-2 transition-colors duration-300 hover:text-texto';

const CURVA = 'ease-[cubic-bezier(0.22,1,0.36,1)]';

export function Navegacion() {
  const [abierto, setAbierto] = useState(false);

  // Con el menú abierto: se bloquea el scroll del fondo, Escape lo cierra y un cambio a escritorio también.
  useEffect(() => {
    if (!abierto) return;
    const anterior = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const teclado = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAbierto(false);
    };
    const escritorio = window.matchMedia('(min-width: 768px)');
    const alCambiar = (e: MediaQueryListEvent) => {
      if (e.matches) setAbierto(false);
    };
    document.addEventListener('keydown', teclado);
    escritorio.addEventListener('change', alCambiar);
    return () => {
      document.body.style.overflow = anterior;
      document.removeEventListener('keydown', teclado);
      escritorio.removeEventListener('change', alCambiar);
    };
  }, [abierto]);

  return (
    <header className="sticky top-0 z-50 border-b border-linea bg-fondo/70 backdrop-blur-xl">
      <div className="mx-auto flex h-16 w-full max-w-(--tuki-ancho-escritorio) items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Logo />
        <nav aria-label="Principal" className="hidden items-center gap-1 md:flex">
          {ENLACES.map((e) => (
            e.href.startsWith('#') ? (
              <a key={e.href} href={e.href} className={enlace}>{e.texto}</a>
            ) : (
              <Link key={e.href} href={e.href} className={enlace}>{e.texto}</Link>
            )
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <Link
            href="/explorar"
            className={`inline-flex h-12 shrink-0 items-center rounded-full bg-marca px-5 text-base font-semibold text-sobre-marca transition-[transform,background-color] duration-300 ${CURVA} hover:bg-marca/90 active:scale-[0.98]`}
          >
            Reservar turno
          </Link>
          <button
            type="button"
            aria-expanded={abierto}
            aria-controls="menu-movil"
            aria-label={abierto ? 'Cerrar menú' : 'Abrir menú'}
            onClick={() => setAbierto((v) => !v)}
            className={`inline-flex size-12 shrink-0 items-center justify-center rounded-full border border-control-borde text-texto transition-transform duration-300 ${CURVA} active:scale-[0.98] md:hidden`}
          >
            <Icono nombre={abierto ? 'cerrar' : 'menu'} className="size-5" />
          </button>
        </div>
      </div>

      {/* Panel del menú móvil: se despliega con grid-rows; cuando está cerrado queda inerte y fuera del orden de tabulación. */}
      <div
        className={`grid overflow-hidden border-t border-linea bg-fondo/95 backdrop-blur-xl transition-[grid-template-rows,opacity] duration-500 ${CURVA} md:hidden ${
          abierto ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
        }`}
      >
        <nav id="menu-movil" aria-label="Menú" inert={!abierto} className="min-h-0">
          <ul className="mx-auto flex w-full max-w-(--tuki-ancho-escritorio) flex-col px-4 py-2 sm:px-6">
            {ENLACES.map((e) => (
              <li key={e.href}>
                {e.href.startsWith('#') ? (
                  <a href={e.href} onClick={() => setAbierto(false)} className="flex min-h-12 items-center text-lg font-medium text-texto">{e.texto}</a>
                ) : (
                  <Link href={e.href} onClick={() => setAbierto(false)} className="flex min-h-12 items-center text-lg font-medium text-texto">{e.texto}</Link>
                )}
              </li>
            ))}
            <li>
              <Link href="/local" onClick={() => setAbierto(false)} className="flex min-h-12 items-center text-lg font-medium text-texto">Soy dueño de un local</Link>
            </li>
          </ul>
        </nav>
      </div>
    </header>
  );
}
