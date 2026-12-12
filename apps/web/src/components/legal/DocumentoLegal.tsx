import Link from 'next/link';
import { esBorrador } from '@/lib/legal';
import { Markdown } from './Markdown';
import { CabeceraBloque } from '@/components/cartel/CabeceraBloque';

/** Página legal: aviso visible de borrador mientras el texto tenga campos [COMPLETAR]. */
export function DocumentoLegalPagina({ fuente, otro }: { fuente: string; otro: { href: string; texto: string } }) {
  const borrador = esBorrador(fuente);
  // El título del documento (primera línea "# ") va a la cabecera de bloque; el resto, al cuerpo.
  const lineas = fuente.split('\n');
  const i = lineas.findIndex((l) => l.startsWith('# '));
  const titulo = i >= 0 ? lineas[i]!.slice(2).replace(/\*\*/g, '').trim() : null;
  const cuerpo = i >= 0 ? [...lineas.slice(0, i), ...lineas.slice(i + 1)].join('\n') : fuente;
  return (
    <main className="flex w-full flex-col pb-16">
      {titulo ? <CabeceraBloque compacta ancho="lectura" titulo={titulo} /> : null}
      <div className="mx-auto w-full max-w-(--tuki-ancho-lectura) px-4 pt-8 sm:px-6">
      {borrador ? (
        <div role="note" className="mb-8 rounded-sm border-2 border-alerta bg-alerta-suave p-4 text-base text-texto">
          <p className="font-semibold">Borrador, pendiente de revisión legal.</p>
          <p className="mt-1">Este texto todavía no es definitivo: faltan datos del responsable que figuran como [COMPLETAR] y falta la revisión de un abogado.</p>
        </div>
      ) : null}
      <Markdown fuente={cuerpo} />
      <p className="mt-10 border-t-2 border-linea pt-6 text-base">
        <Link href={otro.href} className="inline-flex min-h-12 items-center font-semibold text-marca underline underline-offset-4">{otro.texto}</Link>
      </p>
      </div>
    </main>
  );
}
