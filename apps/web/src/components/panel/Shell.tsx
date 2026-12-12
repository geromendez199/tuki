'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Icono } from '@/components/Icon';
import { Logo } from '@/components/Logo';
import { BotonContacto } from '@/components/BotonContacto';
import { EstadoError } from '@/components/ui/EstadoError';
import { EsqueletoPagina } from '@/components/ui/Esqueleto';
import { usePanel } from './PanelProvider';

const SECCIONES = [
  { href: '/panel', texto: 'Hoy', icono: 'inicio' },
  { href: '/panel/turnos', texto: 'Turnos', icono: 'agenda' },
  { href: '/panel/caja', texto: 'Caja', icono: 'caja' },
  { href: '/panel/clientes', texto: 'Clientes', icono: 'equipo' },
  { href: '/panel/torneos', texto: 'Torneos', icono: 'torneo' },
  { href: '/panel/local', texto: 'Mi local', icono: 'ajustes' },
] as const;

const esActiva = (href: string, ruta: string) => (href === '/panel' ? ruta === '/panel' : ruta.startsWith(href));

function Acceso({ titulo, texto, href, accion }: { titulo: string; texto: string; href: string; accion: string }) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-5 py-16 text-center">
      <span className="inline-flex size-12 items-center justify-center rounded-full bg-marca-suave text-marca">
        <Icono nombre="candado" className="size-6" />
      </span>
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold tracking-tight text-texto">{titulo}</h1>
        <p className="text-base text-texto-2">{texto}</p>
      </div>
      <Link href={href} className="inline-flex min-h-12 items-center rounded-full bg-marca px-6 text-base font-semibold text-sobre-marca transition-[transform,background-color] duration-300 hover:bg-marca/90 active:scale-[0.98]">
        {accion}
      </Link>
    </div>
  );
}

/** Shell del panel: barra lateral en escritorio, cabecera y Tab Bar en móvil, avisos arriba. */
export function Shell({ children }: { children: ReactNode }) {
  const ruta = usePathname();
  const { carga, ficha, mensaje, reintentar } = usePanel();
  const nombreLocal = ficha?.nombre ?? '';

  return (
    <div className="min-h-dvh bg-fondo text-texto">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-linea bg-fondo lg:flex">
        <div className="px-6 pt-6 pb-8">
          <Logo />
        </div>
        <nav aria-label="Panel" className="flex flex-col gap-1 px-3">
          {SECCIONES.map((s) => {
            const activa = esActiva(s.href, ruta);
            return (
              <Link
                key={s.href}
                href={s.href}
                aria-current={activa ? 'page' : undefined}
                className={`flex min-h-12 items-center gap-3 rounded-xl px-3 text-base transition-colors duration-300 ${
                  activa ? 'bg-marca-suave font-semibold text-marca' : 'text-texto-2 hover:bg-superficie-hundida hover:text-texto'
                }`}
              >
                <Icono nombre={s.icono} className="size-5" />
                {s.texto}
              </Link>
            );
          })}
        </nav>
        <div className="mt-auto px-6">
          <BotonContacto variante="enlace" texto="Soporte por WhatsApp" />
        </div>
        <p className="px-6 pb-6 text-sm text-texto-2">{nombreLocal}</p>
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-linea bg-fondo px-4 lg:hidden">
          <Logo />
          <div className="flex min-w-0 items-center gap-1">
            <span className="truncate text-sm font-medium text-texto-2">{nombreLocal}</span>
            <BotonContacto variante="icono" texto="Soporte por WhatsApp" />
          </div>
        </header>

        <main id="contenido" className="mx-auto w-full max-w-6xl p-4 pb-28 sm:p-6 lg:p-8 lg:pb-8">
          {carga === 'sin_sesion' ? (
            <Acceso
              titulo="Ingresá para ver el panel."
              texto="El panel muestra los turnos y la caja de tu local. Necesitamos saber quién sos."
              href={`/ingresar?volver=${encodeURIComponent(ruta)}`}
              accion="Iniciar sesión"
            />
          ) : carga === 'sin_local' ? (
            <div className="mx-auto flex max-w-md flex-col items-center gap-5 py-16 text-center">
              <span className="inline-flex size-12 items-center justify-center rounded-full bg-marca-suave text-marca">
                <Icono nombre="ajustes" className="size-6" />
              </span>
              <div className="flex flex-col gap-2">
                <h1 className="text-2xl font-semibold tracking-tight text-texto">Todavía no cargaste tu complejo</h1>
                <p className="text-base text-texto-2">Cargalo una vez y después administrás canchas, horarios y turnos desde acá. Si trabajás en un local ya cargado, pedile a quien lo administra que te sume al equipo.</p>
              </div>
              <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
                <Link href="/registrar-local" className="inline-flex min-h-12 items-center justify-center rounded-full bg-marca px-6 text-base font-semibold text-sobre-marca transition-[transform,background-color] duration-300 hover:bg-marca/90 active:scale-[0.98]">
                  Cargar mi complejo
                </Link>
                <Link href="/reservar" className="inline-flex min-h-12 items-center justify-center rounded-full border border-control-borde px-6 text-base font-semibold text-texto transition-colors duration-300 hover:bg-marca-suave">
                  Quiero reservar como jugador
                </Link>
              </div>
            </div>
          ) : carga === 'error' ? (
            <EstadoError mensaje="No pudimos verificar tu acceso ni cargar el local. Revisá la conexión." onReintentar={reintentar} />
          ) : carga === 'cargando' ? (
            // Mientras se verifica la sesión no se monta ninguna pantalla interna: ni consultas ni datos del local.
            <EsqueletoPagina etiqueta="Verificando tu acceso" filas={4} conMain={false} />
          ) : (
            children
          )}
        </main>
      </div>

      <nav aria-label="Panel" className="fixed inset-x-0 bottom-0 z-40 border-t border-linea bg-fondo pb-[env(safe-area-inset-bottom)] lg:hidden">
        <ul className="mx-auto grid max-w-md grid-cols-6">
          {SECCIONES.map((s) => {
            const activa = esActiva(s.href, ruta);
            return (
              <li key={s.href}>
                <Link
                  href={s.href}
                  aria-current={activa ? 'page' : undefined}
                  className={`flex min-h-14 flex-col items-center justify-center gap-1 text-xs font-medium transition-colors duration-300 ${
                    activa ? 'text-marca' : 'text-texto-2'
                  }`}
                >
                  <Icono nombre={s.icono} className="size-6" />
                  {s.texto}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 top-4 z-[60] flex justify-center px-4 lg:justify-end lg:pr-8">
        {mensaje ? (
          <p
            role={mensaje.tono === 'error' ? 'alert' : 'status'}
            className={`pointer-events-auto rounded-full px-5 py-3 text-sm font-medium shadow-[0_2px_8px_rgb(0,0,0,0.16)] ${
              mensaje.tono === 'error' ? 'bg-error text-fondo' : mensaje.tono === 'aviso' ? 'bg-alerta-suave text-alerta' : 'bg-texto text-fondo'
            }`}
          >
            {mensaje.texto}
          </p>
        ) : null}
      </div>
    </div>
  );
}
