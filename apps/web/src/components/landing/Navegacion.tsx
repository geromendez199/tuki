'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { supabase } from '@tuki/core/src/backend/cliente';
import { BotonContacto } from '@/components/BotonContacto';
import { Icono } from '@/components/Icon';
import { Logo } from '@/components/Logo';
import { SelectorCiudad, type CiudadOpcion } from './SelectorCiudad';

// Único menú del cliente. Cada destino aparece una sola vez.
const ENLACES = [
  { href: '/reservar', texto: 'Reservar' },
  { href: '/mis-turnos', texto: 'Mis turnos' },
] as const;

const enlace =
  'inline-flex min-h-12 items-center rounded-full px-4 text-base font-medium text-texto-2 transition-colors duration-300 hover:text-texto';
const enlaceActivo = 'bg-marca-suave font-semibold text-marca';
const CURVA = 'ease-[cubic-bezier(0.22,1,0.36,1)]';

const activo = (href: string, ruta: string) => ruta === href || ruta.startsWith(`${href}/`);

export function Navegacion({ ciudades, ciudadSlug }: { ciudades: CiudadOpcion[]; ciudadSlug: string | null }) {
  const [abierto, setAbierto] = useState(false);
  const [conSesion, setConSesion] = useState<boolean | null>(null);
  const ruta = usePathname();
  const router = useRouter();

  // Sesión: el botón de la derecha muestra "Ingresar" o "Salir" según el estado real de la cuenta.
  useEffect(() => {
    let vivo = true;
    supabase.auth.getSession().then(({ data }) => {
      if (vivo) setConSesion(Boolean(data.session));
    });
    const { data: escucha } = supabase.auth.onAuthStateChange((_evento, sesion) => {
      setConSesion(Boolean(sesion));
    });
    return () => {
      vivo = false;
      escucha.subscription.unsubscribe();
    };
  }, []);

  async function salir() {
    setAbierto(false);
    await supabase.auth.signOut();
    router.push('/');
    router.refresh();
  }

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

  // "Mi perfil" aparece sólo con sesión iniciada; sin sesión el menú queda igual que antes.
  const enlaces = conSesion ? [...ENLACES, { href: '/mi-perfil', texto: 'Mi perfil' }] : ENLACES;

  const botonCuenta = conSesion ? (
    <button type="button" onClick={salir} className={`${enlace} border border-control-borde`}>Salir</button>
  ) : (
    <Link href="/ingresar" className={`${enlace} border border-control-borde`}>Ingresar</Link>
  );

  return (
    <header className="sticky top-0 z-50 border-b border-linea bg-fondo">
      <div className="mx-auto flex h-16 w-full max-w-(--tuki-ancho-escritorio) items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Logo />
        <nav aria-label="Principal" className="hidden items-center gap-1 md:flex">
          {enlaces.map((e) => (
            <Link key={e.href} href={e.href} aria-current={activo(e.href, ruta) ? 'page' : undefined} className={`${enlace} ${activo(e.href, ruta) ? enlaceActivo : ''}`}>
              {e.texto}
            </Link>
          ))}
          <span className="ml-2 hidden md:inline-flex">{conSesion === null ? null : botonCuenta}</span>
        </nav>
        <div className="flex shrink-0 items-center gap-2 md:ml-2">
          <SelectorCiudad ciudades={ciudades} ciudadSlug={ciudadSlug} />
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

      {/* Panel del menú móvil: cuando está cerrado queda inerte y fuera del orden de tabulación. */}
      <div
        className={`grid overflow-hidden border-t border-linea bg-fondo transition-[grid-template-rows,opacity] duration-500 ${CURVA} md:hidden ${
          abierto ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
        }`}
      >
        <nav id="menu-movil" aria-label="Menú" inert={!abierto} className="min-h-0">
          <ul className="mx-auto flex w-full max-w-(--tuki-ancho-escritorio) flex-col px-4 py-2 sm:px-6">
            {enlaces.map((e) => (
              <li key={e.href}>
                <Link
                  href={e.href}
                  onClick={() => setAbierto(false)}
                  aria-current={activo(e.href, ruta) ? 'page' : undefined}
                  className={`flex min-h-12 items-center text-lg font-medium ${activo(e.href, ruta) ? 'text-marca' : 'text-texto'}`}
                >
                  {e.texto}
                </Link>
              </li>
            ))}
            <li>
              <BotonContacto variante="enlace" texto="Contacto por WhatsApp" />
            </li>
            <li className="py-2">
              {conSesion === null ? null : conSesion ? (
                <button type="button" onClick={salir} className="flex min-h-12 min-w-12 items-center text-lg font-medium text-texto">Salir</button>
              ) : (
                <Link href="/ingresar" onClick={() => setAbierto(false)} className="flex min-h-12 items-center text-lg font-medium text-texto">Ingresar</Link>
              )}
            </li>
          </ul>
        </nav>
      </div>
    </header>
  );
}
