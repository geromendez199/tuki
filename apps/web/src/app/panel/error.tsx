'use client';

import { EstadoError } from '@/components/ui/EstadoError';

// Aísla el fallo a esta parte de la app: el resto (navegación, otros modos) sigue funcionando. La causa técnica queda en los registros del servidor.
export default function ErrorDeSegmento({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div>
      <EstadoError mensaje="Probá de nuevo. Si sigue igual, volvé en unos minutos." onReintentar={reset} />
    </div>
  );
}
