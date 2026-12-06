import type { Metadata } from 'next';
import { Logo } from '@/components/Logo';
import { PanelLocal } from '@/components/PanelLocal';
import { Pie } from '@/components/Pie';
import { categoriasActivas } from '@/lib/publico';

export const metadata: Metadata = { title: 'Equipo del local · Tuki', robots: { index: false, follow: false } };

export default async function PaginaLocal() {
  const categorias = await categoriasActivas();
  return (
    <main className="mx-auto flex w-full max-w-(--tuki-ancho-escritorio) flex-col gap-8 px-4 pt-4 pb-16 sm:px-6 lg:px-8">
      <Logo />
      <header className="flex flex-col gap-2">
        <h1 className="text-[2.5rem] leading-[1.1] font-extrabold tracking-tight text-marca sm:text-5xl">Equipo del local</h1>
        <p className="max-w-prose text-base text-texto-2">Datos, fotos, logo y canchas de tu local. Los cambios se publican al guardar.</p>
      </header>
      <PanelLocal categorias={categorias} />
      <Pie />
    </main>
  );
}
