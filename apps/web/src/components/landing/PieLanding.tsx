import Link from 'next/link';
import { Logo } from '@/components/Logo';
import { BotonContacto } from '@/components/BotonContacto';

// El pie no repite el menú: solo suma accesos para locales y datos de la plataforma.
const COLUMNAS = [
  { titulo: 'Para locales', enlaces: [{ href: '/registrar-local', t: 'Registrar mi cancha' }, { href: '/panel', t: 'Panel del local' }] },
  { titulo: 'Tuki', enlaces: [{ href: '/torneos', t: 'Torneos' }, { href: '/buscar-equipo', t: 'Buscar equipo' }, { href: '/#como-funciona', t: 'Cómo funciona' }] },
  { titulo: 'Legal', enlaces: [{ href: '/privacidad', t: 'Política de privacidad' }, { href: '/terminos', t: 'Términos de uso' }] },
] as const;

const enlaceClase = 'inline-flex min-h-12 items-center text-base text-texto-2 transition-colors duration-300 hover:text-texto';

export function PieLanding() {
  return (
    <footer className="border-t border-linea bg-superficie">
      <div className="mx-auto grid w-full max-w-(--tuki-ancho-escritorio) grid-cols-1 gap-12 px-4 py-16 sm:px-6 lg:grid-cols-[1fr_2fr] lg:px-8">
        <div className="flex flex-col gap-4">
          <Logo />
          <p className="max-w-xs text-base leading-relaxed text-texto-2">Turnos y reservas de canchas en Argentina.</p>
          <BotonContacto />
        </div>
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-3">
          {COLUMNAS.map((c) => (
            <nav key={c.titulo} aria-label={c.titulo} className="flex flex-col">
              <p className="mb-2 text-sm font-semibold text-texto">{c.titulo}</p>
              {c.enlaces.map((e) => (
                <Link key={e.href} href={e.href} className={enlaceClase}>{e.t}</Link>
              ))}
            </nav>
          ))}
        </div>
      </div>
      <div className="border-t border-linea">
        <p className="mx-auto w-full max-w-(--tuki-ancho-escritorio) px-4 py-8 text-sm text-texto-2 sm:px-6 lg:px-8">
          © 2026 Tuki.
        </p>
      </div>
    </footer>
  );
}
