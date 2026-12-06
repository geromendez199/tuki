import { instanteActual } from '@/lib/instante';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { consultarReserva } from '@tuki/core/src/backend/reservas';
import { confirmarHoldAccion } from '@/lib/acciones';
import { horaLocal, importe } from '@/lib/publico';
import { type Moneda } from '@/lib/ciudad';
import { fechaLarga } from '@/lib/reservas-web';
import { textoCobro } from '@/lib/ciudad';
import { modoCobro } from '@/lib/pagos';
import { BotonEnviar } from '@/components/BotonEnviar';
import { Logo } from '@/components/Logo';
import { Progreso } from '@/components/Progreso';
import { ContadorHold } from './contador';

type Busqueda = Record<string, string | string[] | undefined>;
const uno = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function ConfirmarReserva({ params, searchParams }: { params: Promise<{ bookingId: string }>; searchParams: Promise<Busqueda> }) {
  const { bookingId } = await params;
  const p = await searchParams;
  const codigo = (uno(p.codigo) ?? '').toUpperCase();
  const error = uno(p.error);
  const r = codigo ? await consultarReserva(codigo) : null;

  if (r && r.estado !== 'hold') redirect(`/reserva/${r.codigo}`);

  const vencido = !r || !r.expiraEn || r.expiraEn.getTime() <= (await instanteActual());
  if (!r || !r.expiraEn || vencido) {
    return (
      <main className="mx-auto flex w-full max-w-(--tuki-ancho-lectura) flex-col gap-6 px-4 pt-6 pb-16 sm:px-6">
        <h1 className="text-[2.5rem] leading-[1.1] font-extrabold tracking-tight text-marca sm:text-5xl">Se venció el tiempo</h1>
        <p className="text-base text-texto-2">El turno volvió a quedar libre. Podés elegir otro horario.</p>
        <Link href="/explorar" className="inline-flex min-h-12 w-fit items-center rounded-sm bg-marca px-6 text-base font-semibold text-sobre-marca">
          Volver a explorar
        </Link>
      </main>
    );
  }

  const cobro = modoCobro();
  return (
    <main className="mx-auto flex w-full max-w-(--tuki-ancho-lectura) flex-col gap-10 px-4 pt-6 pb-16 sm:px-6">
      <Logo />
      <Progreso actual={2} />

      <header className="flex flex-col gap-4">
        <h1 className="text-[2.5rem] leading-[1.1] font-extrabold tracking-tight text-marca sm:text-5xl">Confirmá tu turno</h1>
        <div className="flex flex-col gap-1 border-l-4 border-marca pl-4">
          <p className="text-base font-semibold text-texto">{r.local}</p>
          <p className="text-base text-texto">{r.recurso}</p>
          <p className="text-base text-texto">
            {fechaLarga(r.inicia, r.zona)}, <span className="tabular-nums">{horaLocal(r.inicia, r.zona)}</span> · Total{' '}
            <span className="font-semibold tabular-nums">{importe(r.montoTotalCentavos, r.moneda as Moneda)}</span>
          </p>
        </div>
      </header>

      <ContadorHold expiraEn={r.expiraEn.toISOString()} />

      {error ? <p role="alert" className="text-base text-error">{error}</p> : null}

      <form action={confirmarHoldAccion} className="flex flex-col gap-6">
        <input type="hidden" name="bookingId" value={bookingId} />
        <input type="hidden" name="codigo" value={r.codigo} />
        <p className="border-t border-linea pt-4 text-sm text-texto-2" data-cobro={cobro.tipo}>{cobro.mensaje}</p>
        <BotonEnviar pendiente="Confirmando…">Confirmar turno</BotonEnviar>
      </form>
      <span className="sr-only">{textoCobro(r.moneda === 'EUR' ? ['transferencia', 'efectivo'] : ['mercadopago'], r.moneda === 'EUR' ? 'ES' : 'AR')}</span>
    </main>
  );
}
