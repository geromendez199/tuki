import type { Metadata } from 'next';
import { AltaLocal } from '@/components/panel/AltaLocal';
import { BotonContacto } from '@/components/BotonContacto';
import { metaPagina } from '@/lib/meta';

export const metadata: Metadata = metaPagina({ titulo: 'Registrar mi local · Tuki', descripcion: 'Cargá tu local con sus canchas, precios y horarios para recibir reservas online.', ruta: '/registrar-local', indexar: false });

export default function PaginaRegistrarLocal() {
  return (
    <main id="contenido" className="mx-auto w-full max-w-2xl px-4 py-8 sm:px-6 sm:py-12">
      <AltaLocal />
      <p className="mt-8 flex flex-wrap items-center gap-x-2 border-t border-linea pt-6 text-base text-texto-2">
        ¿Dudas para cargar tu local? <BotonContacto variante="enlace" texto="Escribinos por WhatsApp" />
      </p>
    </main>
  );
}
