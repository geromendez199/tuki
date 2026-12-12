import type { Metadata } from 'next';
import { Hero } from '@/components/landing/Hero';
import { JsonLd } from '@/components/JsonLd';
import { jsonLdSitio } from '@/lib/datos-estructurados';

export const metadata: Metadata = {
  title: 'Tuki · Reservá cancha de fútbol 5, pádel o tenis',
  description: 'Mirá los horarios libres de las canchas de tu ciudad y reservá online. Fútbol 5, pádel y tenis en Argentina. Si tenés un local, cargá tus canchas y horarios.',
  alternates: { canonical: '/' },
};

export default function Home() {
  return (
    <main className="flex flex-1 flex-col">
      <JsonLd datos={jsonLdSitio()} />
      <Hero />
    </main>
  );
}
