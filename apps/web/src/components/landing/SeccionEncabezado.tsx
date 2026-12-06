import type { ReactNode } from 'react';
import { Revelar } from './Revelar';

type Props = { id: string; titulo: string; children?: ReactNode; centrado?: boolean };

/** Título de sección de la landing: H2 monumental con subtítulo opcional. */
export function SeccionEncabezado({ id, titulo, children, centrado = true }: Props) {
  return (
    <Revelar className={`flex flex-col gap-6 ${centrado ? 'mx-auto max-w-3xl items-center text-center' : 'max-w-3xl'}`}>
      <h2 id={id} className="text-[2.5rem] leading-[1.05] font-bold tracking-[-0.03em] text-balance text-texto sm:text-5xl md:text-6xl">
        {titulo}
      </h2>
      {children ? <div className="max-w-2xl text-lg leading-relaxed text-texto-2 md:text-xl">{children}</div> : null}
    </Revelar>
  );
}
