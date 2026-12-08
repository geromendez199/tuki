import Link from 'next/link';
import { esBorrador } from '@/lib/legal';
import { Markdown } from './Markdown';

/** Página legal: aviso visible de borrador mientras el texto tenga campos [COMPLETAR]. */
export function DocumentoLegalPagina({ fuente, otro }: { fuente: string; otro: { href: string; texto: string } }) {
  const borrador = esBorrador(fuente);
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
      {borrador ? (
        <div role="note" className="mb-8 rounded-sm border border-alerta bg-alerta-suave p-4 text-base text-texto">
          <p className="font-semibold">Borrador, pendiente de revisión legal.</p>
          <p className="mt-1">Este texto todavía no es definitivo: faltan datos del responsable que figuran como [COMPLETAR] y falta la revisión de un abogado.</p>
        </div>
      ) : null}
      <Markdown fuente={fuente} />
      <p className="mt-10 border-t border-linea pt-6 text-base">
        <Link href={otro.href} className="inline-flex min-h-12 items-center font-semibold text-marca underline underline-offset-4">{otro.texto}</Link>
      </p>
    </main>
  );
}
