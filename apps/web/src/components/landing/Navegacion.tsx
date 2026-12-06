'use client';

import { useState } from 'react';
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

export function Navegacion() {
  const [abierto, setAbierto] = useState(false);
  return (
    <header className="sticky top-0 z-50 border-b border-linea bg-fondo/70 backdrop-blur-xl">
      <div className="mx-auto flex h-16 w-full max-w-(--tuki-ancho-escritorio) items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Logo />
        <nav aria-label="Principal" className="hidden items-center gap-1 md:flex">
          {ENLACES.map((e) => (
            <a key={e.href} href={e.href} className={enlace}>{e.texto}</a>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <Link
            href="/explorar"
            className="inline-flex h-12 items-center rounded-full bg-marca px-5 text-base font-semibold text-sobre-marca transition-[transform,background-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-marca/90 active:scale-[0.98]"
          >
            Reservar turno
          </Link>
          <button
            type="button"
            aria-expanded={abierto}
            aria-controls="menu-movil"
            aria-label={abierto ? 'Cerrar menú' : 'Abrir menú'}
            onClick={() => setAbierto((v) => !v)}
            className="inline-flex size-12 items-center justify-center rounded-full border border-control-borde text-texto transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.98] md:hidden"
          >
            <Icono nombre={abierto ? 'cerrar' : 'menu'} className="size-5" />
          </button>
        </div>
      </div>
      <nav id="menu-movil" aria-label="Menú" hidden={!abierto} className="border-t border-linea bg-fondo/95 backdrop-blur-xl md:hidden">
        <ul className="mx-auto flex w-full max-w-(--tuki-ancho-escritorio) flex-col px-4 py-2 sm:px-6">
          {ENLACES.map((e) => (
            <li key={e.href}>
              <a href={e.href} onClick={() => setAbierto(false)} className="flex min-h-12 items-center text-lg font-medium text-texto">{e.texto}</a>
            </li>
          ))}
          <li>
            <Link href="/local" onClick={() => setAbierto(false)} className="flex min-h-12 items-center text-lg font-medium text-texto">Soy dueño de un local</Link>
          </li>
        </ul>
      </nav>
    </header>
  );
}
