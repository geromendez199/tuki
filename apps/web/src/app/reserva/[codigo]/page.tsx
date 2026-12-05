import Link from 'next/link';
import { consultarReserva } from '@tuki/core/src/backend/reservas';
import { cancelarAccion } from '@/lib/acciones';
import { horaLocal, pesos } from '@/lib/publico';
import { fechaLarga, textoWhatsapp } from '@/lib/reservas-web';
import { CopiarTexto } from './copiar';

export const metadata = { title: 'Tu reserva · Tuki' };
type Busqueda = Record<string, string | string[] | undefined>;
const uno = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

const ETIQUETA: Record<string, string> = {
  confirmed: 'Confirmada',
  pending_payment: 'Pendiente de confirmar el pago',
  cancelled: 'Cancelada',
  hold: 'Pendiente de confirmar',
};

export default async function PaginaReserva({ params, searchParams }: { params: Promise<{ codigo: string }>; searchParams: Promise<Busqueda> }) {
  const { codigo } = await params;
  const p = await searchParams;
  const r = await consultarReserva(codigo);
  if (!r) {
    return (
      <main className="mx-auto flex w-full max-w-(--tuki-ancho-lectura) flex-col gap-6 px-4 py-8 sm:px-6">
        <h1 className="text-2xl font-semibold text-marca">No encontramos esa reserva</h1>
        <p className="text-base text-texto-2">Revisá el código. Está en el mensaje de confirmación.</p>
        <Link href="/explorar" className="inline-flex min-h-12 items-center text-base font-semibold text-marca underline">Ver locales</Link>
      </main>
    );
  }

  const cancelable = r.estado === 'confirmed' || r.estado === 'pending_payment';
  const msg = textoWhatsapp({ local: r.local, recurso: r.recurso, inicia: r.inicia, direccion: r.direccion, codigo: r.codigo });

  return (
    <main className="mx-auto flex w-full max-w-(--tuki-ancho-lectura) flex-col gap-8 px-4 py-8 sm:px-6">
      <header className="flex flex-col gap-2">
        {uno(p.nueva) ? <p role="status" className="text-base font-semibold text-ok">Reserva confirmada.</p> : null}
        {uno(p.cancelada) ? <p role="status" className="text-base font-semibold text-texto">Reserva cancelada.</p> : null}
        {uno(p.error) ? <p role="alert" className="text-base text-error">{uno(p.error)}</p> : null}
        <p className="text-sm text-texto-2">Código de reserva</p>
        <p className="text-4xl font-semibold tracking-widest text-marca" aria-label={`Código ${r.codigo.split('').join(' ')}`}>{r.codigo}</p>
        <p className="text-sm text-texto-2">Estado: {ETIQUETA[r.estado] ?? r.estado}</p>
      </header>

      <section aria-labelledby="datos" className="flex flex-col gap-2 border-t border-linea pt-4">
        <h2 id="datos" className="text-xl font-semibold text-texto">Tu turno</h2>
        <p className="text-base text-texto">{r.local} · {r.recurso}</p>
        <p className="text-base text-texto">{fechaLarga(r.inicia)}, {horaLocal(r.inicia)} a {horaLocal(r.termina)}</p>
        {r.direccion ? <p className="text-base text-texto-2">{r.direccion}</p> : null}
        <p className="text-base text-texto-2">Total del turno: {pesos(r.montoTotalCentavos)}</p>
      </section>

      <section aria-labelledby="wa" className="flex flex-col gap-3">
        <h2 id="wa" className="text-xl font-semibold text-texto">Mensaje para WhatsApp</h2>
        <pre className="whitespace-pre-wrap rounded-md border border-linea bg-superficie p-4 font-sans text-sm text-texto">{msg}</pre>
        <CopiarTexto texto={msg} />
      </section>

      {cancelable ? (
        <section aria-labelledby="cancelar" className="flex flex-col gap-3 border-t border-linea pt-4">
          <h2 id="cancelar" className="text-xl font-semibold text-texto">Cancelar turno</h2>
          <p className="text-sm text-texto-2">Se puede cancelar hasta el plazo del local. Si ya pasó, el servidor lo rechaza.</p>
          <form action={cancelarAccion}>
            <input type="hidden" name="codigo" value={r.codigo} />
            <button type="submit" className="min-h-12 rounded-md border border-error px-5 text-base font-semibold text-error">Cancelar mi turno</button>
          </form>
        </section>
      ) : null}
    </main>
  );
}
