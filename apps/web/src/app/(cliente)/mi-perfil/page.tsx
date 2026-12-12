import type { Metadata } from 'next';
import { CabeceraBloque } from '@/components/cartel/CabeceraBloque';
import { MiPerfil } from '@/components/MiPerfil';

export const metadata: Metadata = { title: 'Mi perfil · Tuki', description: 'Tus datos de contacto y preferencias en Tuki.', robots: { index: false, follow: false } };

export default function PaginaMiPerfil() {
  return (
    <main className="flex w-full flex-col pb-16">
      <CabeceraBloque compacta ancho="lectura" titulo="Mi perfil" />
      <div className="mx-auto flex w-full max-w-(--tuki-ancho-lectura) flex-col gap-8 px-4 pt-8 sm:px-6">
      <MiPerfil />
      </div>
    </main>
  );
}
