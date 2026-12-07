'use client';

import { EstadoError } from '@/components/ui/EstadoError';

// Aísla el fallo a esta parte de la app: el resto (navegación, otros modos) sigue funcionando. La causa técnica queda en los registros del servidor.
export default function ErrorDeSegmento({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="mx-auto flex w-full max-w-(--tuki-ancho-escritorio) flex-col gap-6 px-4 pt-4 pb-16 sm:px-6 lg:px-8">
      <EstadoError mensaje="Probá de nuevo. Si sigue igual, volvé en unos minutos." onReintentar={reset} />
    </main>
  );
}
