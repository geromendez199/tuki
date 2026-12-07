import type { Metadata } from 'next';
import { Hero } from '@/components/landing/Hero';

export const metadata: Metadata = {
  title: 'Tuki · Reservá tu cancha',
  description: 'Fútbol 5, pádel y tenis en Rafaela y Madrid. Reservá tu horario o cargá tu local.',
};

export default function Home() {
  return (
    <main className="flex flex-1 flex-col">
      <Hero />
    </main>
  );
}
