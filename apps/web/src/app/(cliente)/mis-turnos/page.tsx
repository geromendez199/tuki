import type { Metadata } from 'next';
import { CabeceraBloque } from '@/components/cartel/CabeceraBloque';
import { MisTurnos } from '@/components/MisTurnos';

export const metadata: Metadata = { title: 'Mis turnos · Tuki', description: 'Tus turnos reservados y la búsqueda por código de reserva.', robots: { index: false, follow: false } };

export default function PaginaMisTurnos() {
  return (
    <main className="flex w-full flex-col pb-16">
      <CabeceraBloque compacta ancho="lectura" titulo="Mis turnos" />
      <div className="mx-auto flex w-full max-w-(--tuki-ancho-lectura) flex-col gap-8 px-4 pt-8 sm:px-6">
      <MisTurnos />
      </div>
    </main>
  );
}
