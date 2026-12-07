import type { Metadata } from 'next';
import { PanelAdmin } from '@/components/admin/PanelAdmin';

export const metadata: Metadata = {
  title: 'Administración · Tuki',
  description: 'Administración de la plataforma Tuki.',
  robots: { index: false, follow: false },
};

// Solo admin_general ve el contenido: PanelAdmin verifica el acceso y responde 404 si no corresponde.
export default function PaginaAdmin() {
  return (
    <main id="contenido" className="mx-auto w-full max-w-6xl px-4 pt-6 pb-16 sm:px-6 lg:px-8">
      <h1 className="sr-only">Administración de Tuki</h1>
      <PanelAdmin />
    </main>
  );
}
