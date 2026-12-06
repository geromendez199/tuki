import Image from 'next/image';
import Link from 'next/link';

// Logo de Tuki como enlace al inicio. Usar una sola vez por pantalla, en el encabezado.
export function Logo() {
  return (
    <Link href="/" aria-label="Tuki, inicio" className="inline-flex min-h-12 items-center rounded-sm">
      <Image src="/tuki-wordmark.svg" alt="" width={1152} height={356} className="h-auto w-28" />
    </Link>
  );
}
