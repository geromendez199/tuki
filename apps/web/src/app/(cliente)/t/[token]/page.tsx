import type { Metadata } from 'next';
import { CabeceraBloque } from '@/components/cartel/CabeceraBloque';
import { BotonEnlace } from '@/components/cartel/Boton';
import { ComprobanteReserva } from '@/components/cartel/ComprobanteReserva';
import { enlaceTurno, fechaHoraLocal } from '@/lib/publico';

// El enlace de un turno no debe indexarse. Sólo muestra datos sanitizados (sin nombre, teléfono, email ni código).
export const metadata: Metadata = { title: 'Turno compartido · Tuki', description: 'Datos de un turno que te compartieron: cancha, día y horario.', robots: { index: false, follow: false } };

export default async function TurnoCompartido({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const turno = await enlaceTurno(token);

  if (!turno) {
    return (
      <main className="flex w-full flex-col pb-16">
        <CabeceraBloque compacta ancho="lectura" titulo="Este enlace no es válido" subtitulo="Puede que el turno haya vencido, se haya cancelado o que el enlace haya sido revocado." />
        <div className="mx-auto flex w-full max-w-(--tuki-ancho-lectura) flex-col gap-6 px-4 pt-8 sm:px-6">
          <BotonEnlace href="/reservar" sombra className="w-fit">Buscar turnos</BotonEnlace>
        </div>
      </main>
    );
  }

  // Turno compartido: el mismo comprobante del cartel, sin código ni datos personales (el enlace es público).
  return (
    <main className="flex w-full flex-col pb-16">
      <CabeceraBloque compacta ancho="lectura" titulo={`Turno en ${turno.complejo}`} />
      <div className="mx-auto flex w-full max-w-(--tuki-ancho-lectura) flex-col gap-6 px-4 pt-8 sm:px-6">
        <ComprobanteReserva
          etiqueta="Turno compartido"
          titulo="Datos del turno"
          sombra
          filas={[
            ['Cancha', turno.cancha],
            ['Deporte', turno.deporte],
            ['Desde', fechaHoraLocal(turno.iniciaEn, turno.zona)],
            ['Hasta', fechaHoraLocal(turno.terminaEn, turno.zona)],
          ]}
          estado={turno.estado === 'confirmado' ? { texto: 'Confirmado', tono: 'ok' } : { texto: 'En proceso: todavía no está confirmado', tono: 'alerta' }}
        />
        <p className="text-sm text-texto-2">Este enlace no muestra datos personales ni el código de reserva.</p>
      </div>
    </main>
  );
}
