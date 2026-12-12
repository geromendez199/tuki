import type { Metadata } from 'next';
import { AltaLocal } from '@/components/panel/AltaLocal';
import { BotonContacto } from '@/components/BotonContacto';
import { metaPagina } from '@/lib/meta';
import Link from 'next/link';
import { CabeceraBloque } from '@/components/cartel/CabeceraBloque';

export const metadata: Metadata = metaPagina({ titulo: 'Registrar mi local · Tuki', descripcion: 'Cargá tu local con sus canchas, precios y horarios para recibir reservas online.', ruta: '/registrar-local', indexar: false });

export default function PaginaRegistrarLocal() {
  return (
    <main id="contenido" className="flex w-full flex-col pb-16">
      <CabeceraBloque
        compacta
        ancho="lectura"
        idTitulo="alta-titulo"
        antes={
          <nav aria-label="Volver">
            <Link href="/" className="inline-flex min-h-12 items-center text-base text-sobre-bloque underline underline-offset-4">Volver al inicio</Link>
          </nav>
        }
        titulo="Registrar mi local"
        planos={['futbol5', 'padel']}
      />
      <div className="mx-auto w-full max-w-(--tuki-ancho-lectura) px-4 pt-8 sm:px-6">
        <AltaLocal />
        <p className="mt-8 flex flex-wrap items-center gap-x-2 border-t-2 border-linea pt-6 text-base text-texto-2">
          ¿Dudas para cargar tu local? <BotonContacto variante="enlace" texto="Escribinos por WhatsApp" />
        </p>
      </div>
    </main>
  );
}
