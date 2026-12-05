import Link from 'next/link';
import { disponibilidad } from '@tuki/core/src/backend/reservas';
import { crearHoldAccion } from '@/lib/acciones';
import { fechaDeInstante, fechaLocal, horaLocal, pesos } from '@/lib/publico';
import { fechaLarga, TEXTO_SENA } from '@/lib/reservas-web';
import { modoCobro } from '@/lib/pagos';

export const metadata = { title: 'Reservar · Tuki' };
type Busqueda = Record<string, string | string[] | undefined>;
const uno = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
const campo = 'min-h-12 w-full rounded-md border border-linea bg-superficie px-3 text-base text-texto';

export default async function Reservar({ searchParams }: { searchParams: Promise<Busqueda> }) {
  const p = await searchParams;
  const recurso = uno(p.recurso) ?? '';
  const inicia = uno(p.inicia) ?? '';
  const slug = uno(p.slug) ?? '';
  const error = uno(p.error);
  const volverA = slug ? `/v/${encodeURIComponent(slug)}?fecha=${fechaLocal(0)}` : '/explorar';

  // El precio y la disponibilidad salen del servidor: se vuelven a consultar, no se confían de la URL.
  const fecha = inicia ? new Date(inicia) : null;
  const valido = fecha && !Number.isNaN(fecha.getTime());
  const slots = valido && recurso ? await disponibilidad(recurso, fechaDeInstante(fecha)).catch(() => []) : [];
  const slot = fecha ? slots.find((s) => s.inicia.getTime() === fecha.getTime()) : undefined;
  const cobro = modoCobro();

  if (!slot || !slot.disponible) {
    return (
      <main className="mx-auto flex w-full max-w-(--tuki-ancho-lectura) flex-col gap-6 px-4 py-8 sm:px-6">
        <h1 className="text-2xl font-semibold text-marca">Ese horario ya no está disponible</h1>
        <p className="text-base text-texto-2">Puede que alguien lo haya reservado o que el día ya no coincida. Elegí otro turno.</p>
        <Link href={volverA} className="inline-flex min-h-12 items-center text-base font-semibold text-marca underline">Volver a los horarios</Link>
      </main>
    );
  }

  return (
    <main className="mx-auto flex w-full max-w-(--tuki-ancho-lectura) flex-col gap-8 px-4 py-8 sm:px-6">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-semibold tracking-tight text-marca">Reservar turno</h1>
        <p className="text-base text-texto">
          {fechaLarga(slot.inicia)}, {horaLocal(slot.inicia)} · {pesos(slot.precioCentavos)}
        </p>
        <p className="text-sm text-texto-2">Tenés 7 minutos para completar los datos. Después el turno vuelve a quedar libre.</p>
      </header>

      {error ? <p role="alert" className="text-base text-error">{error}</p> : null}

      <form action={crearHoldAccion} className="flex flex-col gap-5">
        <input type="hidden" name="recurso" value={recurso} />
        <input type="hidden" name="inicia" value={slot.inicia.toISOString()} />
        <input type="hidden" name="slug" value={slug} />

        <div className="flex flex-col gap-1">
          <label htmlFor="nombre" className="text-sm font-medium text-texto">Nombre</label>
          <input id="nombre" name="nombre" required minLength={2} autoComplete="name" className={campo} />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="telefono" className="text-sm font-medium text-texto">WhatsApp</label>
          <input id="telefono" name="telefono" type="tel" required autoComplete="tel" placeholder="+54 9 3492 …" aria-describedby="telefono-ayuda" className={campo} />
          <p id="telefono-ayuda" className="text-sm text-texto-2">Con código de área. Ahí te llega el código de reserva.</p>
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="email" className="text-sm font-medium text-texto">Email (opcional)</label>
          <input id="email" name="email" type="email" autoComplete="email" className={campo} />
        </div>

        <p className="rounded-md border border-linea p-4 text-sm text-texto-2" data-cobro={cobro.tipo}>{cobro.mensaje}</p>

        <button type="submit" className="min-h-12 rounded-md bg-marca px-5 text-base font-semibold text-sobre-marca">Reservar y bloquear 7 minutos</button>
      </form>
      <span className="sr-only">{TEXTO_SENA}</span>
    </main>
  );
}
