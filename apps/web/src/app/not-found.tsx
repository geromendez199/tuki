import type { Metadata } from 'next';
import Link from 'next/link';
import { Logo } from '@/components/Logo';
import { BotonContacto } from '@/components/BotonContacto';

export const metadata: Metadata = {
  title: 'Página no encontrada · Tuki',
  description: 'La dirección no existe o el enlace venció. Volvé al inicio o buscá turnos.',
  robots: { index: false, follow: false },
};

export default function NoEncontrado() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-10 px-4 py-16 text-center">
      <Logo />
      <div className="flex max-w-md flex-col items-center gap-4">
        <p className="text-sm font-semibold text-texto-2">Error 404</p>
        <h1 className="text-[2.5rem] leading-[1.05] font-bold tracking-[-0.03em] text-balance text-texto sm:text-5xl">
          No encontramos esa página.
        </h1>
        <p className="text-base leading-relaxed text-texto-2">Puede que el enlace esté vencido o que la dirección tenga un error.</p>
      </div>
      <div className="mx-auto flex w-full max-w-xs flex-col items-stretch justify-center gap-3 sm:max-w-none sm:flex-row sm:items-center">
        <Link href="/" className="inline-flex min-h-12 items-center justify-center rounded-full bg-marca px-6 text-base font-semibold text-sobre-marca transition-[transform,background-color] duration-300 hover:bg-marca/90 active:scale-[0.98]">
          Volver al inicio
        </Link>
        <Link href="/reservar" className="inline-flex min-h-12 items-center justify-center rounded-full border border-control-borde px-6 text-base font-semibold text-texto transition-colors duration-300 hover:bg-marca-suave">
          Ver turnos
        </Link>
      </div>
      <BotonContacto variante="enlace" texto="¿Necesitás ayuda? Escribinos por WhatsApp" />
    </main>
  );
}
