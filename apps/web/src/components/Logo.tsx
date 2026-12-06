import Image from 'next/image';
import Link from 'next/link';

// Logo de Tuki como enlace al inicio. Usar una sola vez por pantalla, en el encabezado.
export function Logo() {
  return (
    <Link href="/" aria-label="Tuki, inicio" className="inline-flex min-h-12 items-center rounded-sm">
      <Image src="/tuki-logo.svg" alt="" width={96} height={96} className="h-auto w-20" />
    </Link>
  );
}
