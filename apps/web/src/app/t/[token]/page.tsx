import type { Metadata } from 'next';
import Link from 'next/link';
import { Logo } from '@/components/Logo';
import { Pie } from '@/components/Pie';
import { enlaceTurno, fechaHoraLocal } from '@/lib/publico';

// El enlace de un turno no debe indexarse. Sólo muestra datos sanitizados (sin nombre, teléfono, email ni código).
export const metadata: Metadata = { title: 'Turno compartido · Tuki', robots: { index: false, follow: false } };

export default async function TurnoCompartido({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const turno = await enlaceTurno(token);

  return (
    <main className="mx-auto flex w-full max-w-(--tuki-ancho-lectura) flex-col gap-8 px-4 pt-4 pb-16 sm:px-6">
      <Logo />
      {turno ? (
        <section aria-labelledby="turno" className="flex flex-col gap-6">
          <header className="flex flex-col gap-2">
            <h1 id="turno" className="text-[2rem] leading-[1.1] font-extrabold tracking-tight text-marca">Turno en {turno.complejo}</h1>
            <p className="text-base font-semibold text-texto">{turno.estado === 'confirmado' ? 'Confirmado' : 'En proceso: todavía no está confirmado'}</p>
          </header>
          <dl className="grid gap-4 sm:grid-cols-2">
            <div><dt className="text-sm text-texto-2">Cancha</dt><dd className="text-base font-semibold text-texto">{turno.cancha}</dd></div>
            <div><dt className="text-sm text-texto-2">Deporte</dt><dd className="text-base font-semibold text-texto">{turno.deporte}</dd></div>
            <div><dt className="text-sm text-texto-2">Desde</dt><dd className="text-base font-semibold text-texto">{fechaHoraLocal(turno.iniciaEn, turno.zona)}</dd></div>
            <div><dt className="text-sm text-texto-2">Hasta</dt><dd className="text-base font-semibold text-texto">{fechaHoraLocal(turno.terminaEn, turno.zona)}</dd></div>
          </dl>
          <p className="text-sm text-texto-2">Este enlace no muestra datos personales ni el código de reserva.</p>
        </section>
      ) : (
        <section aria-labelledby="no-valido" className="flex flex-col gap-3 rounded-sm border border-linea p-6">
          <h1 id="no-valido" className="text-2xl font-bold text-texto">Este enlace no es válido</h1>
          <p className="text-base text-texto-2">Puede que el turno haya vencido, se haya cancelado o que el enlace haya sido revocado.</p>
          <Link href="/explorar" className="inline-flex min-h-12 w-fit items-center text-base font-semibold text-marca underline underline-offset-4">Buscar turnos</Link>
        </section>
      )}
      <Pie />
    </main>
  );
}
