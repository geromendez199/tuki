import type { Metadata } from 'next';
import { MiPerfil } from '@/components/MiPerfil';

export const metadata: Metadata = { title: 'Mi perfil · Tuki', description: 'Tus datos de contacto y preferencias en Tuki.', robots: { index: false, follow: false } };

export default function PaginaMiPerfil() {
  return (
    <main className="mx-auto flex w-full max-w-(--tuki-ancho-lectura) flex-col gap-8 px-4 pt-8 pb-16 sm:px-6">
      <h1 className="text-[2.5rem] leading-[1.1] font-extrabold tracking-tight text-marca sm:text-5xl">Mi perfil</h1>
      <MiPerfil />
    </main>
  );
}
