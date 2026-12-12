import type { Metadata } from 'next';
import { Hero } from '@/components/landing/Hero';
import { JsonLd } from '@/components/JsonLd';
import { jsonLdSitio } from '@/lib/datos-estructurados';
import { metaPagina } from '@/lib/meta';

export const metadata: Metadata = metaPagina({
  titulo: 'Tuki · Reservá cancha de fútbol 5, pádel o tenis',
  descripcion: 'Mirá los horarios libres de las canchas de tu ciudad y reservá online. Fútbol 5, pádel y tenis en Argentina. Si tenés un local, cargá tus canchas y horarios.',
  ruta: '/',
});

export default function Home() {
  return (
    <main className="flex flex-1 flex-col">
      <JsonLd datos={jsonLdSitio()} />
      <Hero />
    </main>
  );
}
