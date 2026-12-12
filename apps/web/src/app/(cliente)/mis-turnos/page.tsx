import type { Metadata } from 'next';
import { MisTurnos } from '@/components/MisTurnos';

export const metadata: Metadata = { title: 'Mis turnos · Tuki', description: 'Tus turnos reservados y la búsqueda por código de reserva.', robots: { index: false, follow: false } };

export default function PaginaMisTurnos() {
  return (
    <main className="mx-auto flex w-full max-w-(--tuki-ancho-lectura) flex-col gap-8 px-4 pt-8 pb-16 sm:px-6">
      <h1 className="text-[2.5rem] leading-[1.1] font-extrabold tracking-tight text-marca sm:text-5xl">Mis turnos</h1>
      <MisTurnos />
    </main>
  );
}
