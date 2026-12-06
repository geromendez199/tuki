import type { Metadata } from 'next';
import { Navegacion } from '@/components/landing/Navegacion';
import { Hero } from '@/components/landing/Hero';
import { PieLanding } from '@/components/landing/PieLanding';

export const metadata: Metadata = {
  title: 'Tuki · Reservá tu cancha',
  description: 'Fútbol 5, pádel y tenis en Rafaela y Madrid. Reservá tu horario o cargá tu local.',
};

export default function Home() {
  return (
    <div className="flex min-h-dvh flex-col overflow-x-hidden">
      <Navegacion />
      <main className="flex flex-1 flex-col">
        <Hero />
      </main>
      <PieLanding />
    </div>
  );
}
