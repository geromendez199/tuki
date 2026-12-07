import type { Metadata } from 'next';
import { AltaLocal } from '@/components/panel/AltaLocal';

export const metadata: Metadata = { title: 'Registrar mi local · Tuki', robots: { index: false, follow: false } };

export default function PaginaRegistrarLocal() {
  return (
    <main id="contenido" className="mx-auto w-full max-w-2xl px-4 py-8 sm:px-6 sm:py-12">
      <AltaLocal />
    </main>
  );
}
