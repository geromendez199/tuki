import { redirect } from 'next/navigation';
import { consultarReserva } from '@tuki/core/src/backend/reservas';
import { confirmarHoldAccion } from '@/lib/acciones';
import { horaLocal, pesos } from '@/lib/publico';
import { fechaLarga, TEXTO_SENA } from '@/lib/reservas-web';
import { modoCobro } from '@/lib/pagos';
import { ContadorHold } from './contador';
import Link from 'next/link';

type Busqueda = Record<string, string | string[] | undefined>;
const uno = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function ConfirmarReserva({ params, searchParams }: { params: Promise<{ bookingId: string }>; searchParams: Promise<Busqueda> }) {
  const { bookingId } = await params;
  const p = await searchParams;
  const codigo = (uno(p.codigo) ?? '').toUpperCase();
  const error = uno(p.error);
  const r = codigo ? await consultarReserva(codigo) : null;

  if (r && r.estado !== 'hold') redirect(`/reserva/${r.codigo}`);

  const vencido = !r || !r.expiraEn || r.expiraEn.getTime() <= Date.now();
  if (!r || !r.expiraEn || vencido) {
    return (
      <main className="mx-auto flex w-full max-w-(--tuki-ancho-lectura) flex-col gap-6 px-4 py-8 sm:px-6">
        <h1 className="text-2xl font-semibold text-marca">Se venció el tiempo</h1>
        <p className="text-base text-texto-2">El turno volvió a quedar libre. Podés elegir otro horario.</p>
        <Link href="/explorar" className="inline-flex min-h-12 items-center text-base font-semibold text-marca underline">Volver a explorar</Link>
      </main>
    );
  }

  const cobro = modoCobro();
  return (
    <main className="mx-auto flex w-full max-w-(--tuki-ancho-lectura) flex-col gap-8 px-4 py-8 sm:px-6">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-semibold tracking-tight text-marca">Confirmá tu turno</h1>
        <p className="text-base text-texto">{r.local} · {r.recurso}</p>
        <p className="text-base text-texto">{fechaLarga(r.inicia)}, {horaLocal(r.inicia)} · {pesos(r.montoTotalCentavos)}</p>
        <ContadorHold expiraEn={r.expiraEn.toISOString()} />
      </header>

      {error ? <p role="alert" className="text-base text-error">{error}</p> : null}

      <form action={confirmarHoldAccion} className="flex flex-col gap-4">
        <input type="hidden" name="bookingId" value={bookingId} />
        <input type="hidden" name="codigo" value={r.codigo} />
        <p className="rounded-md border border-linea p-4 text-sm text-texto-2" data-cobro={cobro.tipo}>{cobro.mensaje}</p>
        <button type="submit" className="min-h-12 rounded-md bg-marca px-5 text-base font-semibold text-sobre-marca">Confirmar turno</button>
      </form>
      <span className="sr-only">{TEXTO_SENA}</span>
    </main>
  );
}
