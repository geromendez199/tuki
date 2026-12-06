import Link from 'next/link';
import { BotonEnviar } from '@/components/BotonEnviar';
import { Icono } from '@/components/Icon';
import { Logo } from '@/components/Logo';
import { Progreso } from '@/components/Progreso';
import { disponibilidad } from '@tuki/core/src/backend/reservas';
import { crearHoldAccion } from '@/lib/acciones';
import { fechaDeInstante, fechaLocal, horaLocal, importe } from '@/lib/publico';
import { fechaLarga } from '@/lib/reservas-web';
import { ciudadOIr } from '@/lib/ciudad-servidor';
import { SesionOculta } from '@/components/SesionOculta';
import { textoCobro } from '@/lib/ciudad';
import { modoCobro } from '@/lib/pagos';

export const metadata = { title: 'Reservar · Tuki' };
type Busqueda = Record<string, string | string[] | undefined>;
const uno = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
const campo = 'min-h-12 w-full rounded-sm border border-control-borde bg-superficie px-3 text-base text-texto';
const etiqueta = 'text-sm font-semibold text-texto';

export default async function Reservar({ searchParams }: { searchParams: Promise<Busqueda> }) {
  const ciudad = await ciudadOIr();
  const p = await searchParams;
  const recurso = uno(p.recurso) ?? '';
  const inicia = uno(p.inicia) ?? '';
  const slug = uno(p.slug) ?? '';
  const error = uno(p.error);
  const volverA = slug ? `/v/${encodeURIComponent(slug)}?fecha=${fechaLocal(ciudad.zona, 0)}` : '/explorar';

  // El precio y la disponibilidad salen del servidor: se vuelven a consultar, no se confían de la URL.
  const fecha = inicia ? new Date(inicia) : null;
  const valido = fecha && !Number.isNaN(fecha.getTime());
  const slots = valido && recurso ? await disponibilidad(recurso, fechaDeInstante(fecha, ciudad.zona)).catch(() => []) : [];
  const slot = fecha ? slots.find((s) => s.inicia.getTime() === fecha.getTime()) : undefined;
  const cobro = modoCobro();

  if (!slot || !slot.disponible) {
    return (
      <main className="mx-auto flex w-full max-w-(--tuki-ancho-lectura) flex-col gap-6 px-4 pt-6 pb-16 sm:px-6">
        <h1 className="text-[2.5rem] leading-[1.1] font-extrabold tracking-tight text-marca sm:text-5xl">Ese horario ya no está disponible</h1>
        <p className="text-base text-texto-2">Puede que alguien lo haya reservado o que el día ya no coincida. Elegí otro turno.</p>
        <Link href={volverA} className="inline-flex min-h-12 w-fit items-center rounded-sm bg-marca px-6 text-base font-semibold text-sobre-marca">
          Volver a los horarios
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto flex w-full max-w-(--tuki-ancho-lectura) flex-col gap-10 px-4 pt-6 pb-16 sm:px-6">
      <Logo />
      <Progreso actual={1} />

      <header className="flex flex-col gap-4">
        <h1 className="text-[2.5rem] leading-[1.1] font-extrabold tracking-tight text-marca sm:text-5xl">Tus datos</h1>
        <div className="flex flex-col gap-1 border-l-4 border-marca pl-4">
          <p className="text-base font-semibold text-texto">
            {fechaLarga(slot.inicia, ciudad.zona)}, <span className="tabular-nums">{horaLocal(slot.inicia, ciudad.zona)}</span>
          </p>
          <p className="text-base text-texto-2">
            Total del turno: <span className="font-semibold tabular-nums text-texto">{importe(slot.precioCentavos, ciudad.moneda)}</span>
          </p>
        </div>
        <p className="flex items-start gap-2 text-sm text-texto-2">
          <Icono nombre="cronometro" className="mt-0.5 size-4 shrink-0" />
          Tenés 7 minutos para completar los datos. Después el turno vuelve a quedar libre.
        </p>
      </header>

      {error ? <p role="alert" className="text-base text-error">{error}</p> : null}

      <form action={crearHoldAccion} className="flex flex-col gap-6">
        <input type="hidden" name="recurso" value={recurso} />
        <input type="hidden" name="inicia" value={slot.inicia.toISOString()} />
        <input type="hidden" name="slug" value={slug} />
        <SesionOculta />

        <div className="flex flex-col gap-2">
          <label htmlFor="nombre" className={etiqueta}>Nombre</label>
          <input id="nombre" name="nombre" required minLength={2} autoComplete="name" className={campo} />
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="telefono" className={etiqueta}>WhatsApp</label>
          <input id="telefono" name="telefono" type="tel" required autoComplete="tel" placeholder="+54 9 3492 …" aria-describedby="telefono-ayuda" className={campo} />
          <p id="telefono-ayuda" className="text-sm text-texto-2">Con código de área. Ahí te llega el código de reserva.</p>
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="email" className={etiqueta}>Email (opcional)</label>
          <input id="email" name="email" type="email" autoComplete="email" className={campo} />
        </div>

        <p className="border-t border-linea pt-4 text-sm text-texto-2" data-cobro={cobro.tipo}>{cobro.mensaje}</p>

        <BotonEnviar pendiente="Bloqueando el turno…">Reservar y bloquear 7 minutos</BotonEnviar>
      </form>
      <span className="sr-only">{textoCobro(ciudad.pais === 'ES' ? ['transferencia', 'efectivo'] : ['mercadopago'], ciudad.pais)}</span>
    </main>
  );
}
