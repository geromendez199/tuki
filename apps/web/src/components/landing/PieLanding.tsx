import Link from 'next/link';
import { Logo } from '@/components/Logo';

const COLUMNAS = [
  { titulo: 'Producto', enlaces: [{ href: '/explorar', t: 'Turnos' }, { href: '/torneos', t: 'Torneos' }, { href: '/buscar-equipo', t: 'Buscar equipo o rival' }] },
  { titulo: 'Recursos', enlaces: [{ href: '#como-funciona', t: 'Cómo funciona' }, { href: '#preguntas', t: 'Preguntas' }, { href: '/ciudad', t: 'Elegir ciudad' }] },
  { titulo: 'Cuenta', enlaces: [{ href: '/ingresar', t: 'Ingresar' }, { href: '/registro', t: 'Crear cuenta' }, { href: '/local', t: 'Equipo del local' }] },
] as const;

export function PieLanding() {
  return (
    <footer className="border-t border-linea bg-superficie">
      <div className="mx-auto grid w-full max-w-(--tuki-ancho-escritorio) grid-cols-1 gap-10 px-4 py-12 sm:px-6 sm:grid-cols-2 lg:grid-cols-4 lg:px-8">
        <div className="flex flex-col gap-4">
          <Logo />
          <p className="max-w-prose text-base leading-relaxed text-texto-2">Turnos y reservas de canchas en Argentina y España.</p>
        </div>
        {COLUMNAS.map((c) => (
          <nav key={c.titulo} aria-label={c.titulo} className="flex flex-col gap-1">
            <p className="mb-2 text-sm font-semibold uppercase tracking-wide text-texto-2">{c.titulo}</p>
            {c.enlaces.map((e) =>
              e.href.startsWith('#') ? (
                <a key={e.href} href={e.href} className="inline-flex min-h-12 items-center text-base text-texto hover:underline focus-visible:outline-none">{e.t}</a>
              ) : (
                <Link key={e.href} href={e.href} className="inline-flex min-h-12 items-center text-base text-texto hover:underline focus-visible:outline-none">{e.t}</Link>
              ),
            )}
          </nav>
        ))}
      </div>
      <div className="border-t border-linea">
        <p className="mx-auto w-full max-w-(--tuki-ancho-escritorio) px-4 py-6 text-sm text-texto-2 sm:px-6 lg:px-8">
          © 2026 Tuki. Los locales y datos que se ven acá son de ejemplo.
        </p>
      </div>
    </footer>
  );
}
