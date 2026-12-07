import type { ReactNode } from 'react';
import { Navegacion } from '@/components/landing/Navegacion';
import { PieLanding } from '@/components/landing/PieLanding';

/** Cascarón del cliente: un solo menú arriba y un solo pie. Las páginas no repiten logo ni pie. */
export default function LayoutCliente({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col overflow-x-hidden">
      <Navegacion />
      <div className="flex flex-1 flex-col">{children}</div>
      <PieLanding />
    </div>
  );
}
