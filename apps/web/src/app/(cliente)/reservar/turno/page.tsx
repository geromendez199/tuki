import Link from 'next/link';
import { BotonEnviar } from '@/components/BotonEnviar';
import { Icono } from '@/components/Icon';
import { Progreso } from '@/components/Progreso';
import { disponibilidad } from '@tuki/core/src/backend/reservas';
import { reservarAccion } from '@/lib/acciones';
import { fechaDeInstante, fechaLocal, horaLocal, importe, obtenerLocalActual } from '@/lib/publico';
import { fechaLarga } from '@/lib/reservas-web';
import { ciudadOIr } from '@/lib/ciudad-servidor';
import { SesionOculta } from '@/components/SesionOculta';
import { textoCobro } from '@/lib/ciudad';
import { modoCobro } from '@/lib/pagos';

export const metadata = { title: 'Confirmá tu turno · Tuki' };
type Busqueda = Record<string, string | string[] | undefined>;
const uno = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
const campo = 'min-h-12 w-full rounded-sm border border-control-borde bg-superficie px-3 text-base text-texto';
const etiqueta = 'text-sm font-semibold text-texto';

/** Paso 4: datos de contacto y confirmación del turno en un solo envío. */
export default async function ConfirmarTurno({ searchParams }: { searchParams: Promise<Busqueda> }) {
  const p = await searchParams;
  const recurso = uno(p.recurso) ?? '';
  const inicia = uno(p.inicia) ?? '';
  const slug = uno(p.slug) ?? '';
  const error = uno(p.error);
  // Con el local en la URL, la ciudad sale del propio local: no depende de la cookie ni manda a elegir país.
  const ciudad = (slug ? (await obtenerLocalActual(slug))?.ciudad : undefined) ?? (await ciudadOIr());
  const volverA = slug ? `/v/${encodeURIComponent(slug)}?fecha=${fechaLocal(ciudad.zona, 0)}` : '/reservar';

  // El precio y la disponibilidad salen del servidor: se vuelven a consultar, no se confían de la URL.
  const fecha = inicia ? new Date(inicia) : null;
  const valido = fecha && !Number.isNaN(fecha.getTime());
  const duracionPedida = Number(uno(p.duracion)) || undefined;
  const slots = valido && recurso ? await disponibilidad(recurso, fechaDeInstante(fecha, ciudad.zona), duracionPedida).catch(() => []) : [];
  const slot = fecha ? slots.find((s) => s.inicia.getTime() === fecha.getTime()) : undefined;
  const cobro = modoCobro();

  if (!slot || !slot.disponible) {
    return (
      <main className="mx-auto flex w-full max-w-(--tuki-ancho-lectura) flex-col gap-6 px-4 pt-8 pb-16 sm:px-6">
        <h1 className="text-[2.5rem] leading-[1.1] font-extrabold tracking-tight text-marca sm:text-5xl">Ese horario ya no está disponible</h1>
        <p className="text-base text-texto-2">Puede que alguien lo haya reservado o que el día ya no coincida. Elegí otro turno.</p>
        <Link href={volverA} className="inline-flex min-h-12 w-fit items-center rounded-sm bg-marca px-6 text-base font-semibold text-sobre-marca">
          Volver a los horarios
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto flex w-full max-w-(--tuki-ancho-lectura) flex-col gap-10 px-4 pt-8 pb-16 sm:px-6">
      <Progreso actual={2} />

      <header className="flex flex-col gap-4">
        <h1 className="text-[2.5rem] leading-[1.1] font-extrabold tracking-tight text-marca sm:text-5xl">Confirmá tu turno</h1>
        <div className="flex flex-col gap-1 border-l-4 border-marca pl-4">
          <p className="text-base font-semibold text-texto">
            {fechaLarga(slot.inicia, ciudad.zona)}, <span className="tabular-nums">{horaLocal(slot.inicia, ciudad.zona)}</span>
            <span className="font-normal text-texto-2"> · turno de {Math.round((slot.termina.getTime() - slot.inicia.getTime()) / 60000)} minutos</span>
          </p>
          <p className="text-base text-texto-2">
            Total del turno: <span className="font-semibold tabular-nums text-texto">{importe(slot.precioCentavos, ciudad.moneda)}</span>
          </p>
        </div>
        <p className="flex items-start gap-2 text-sm text-texto-2">
          <Icono nombre="ok" className="mt-0.5 size-4 shrink-0" />
          Al confirmar, el turno queda reservado a tu nombre. Si el local pide seña, te la mostramos en el comprobante.
        </p>
      </header>

      {error ? <p role="alert" className="rounded-sm bg-error-suave px-4 py-3 text-base text-error">{error}</p> : null}

      <form action={reservarAccion} className="flex flex-col gap-6">
        <input type="hidden" name="recurso" value={recurso} />
        <input type="hidden" name="inicia" value={slot.inicia.toISOString()} />
        <input type="hidden" name="slug" value={slug} />
        <input type="hidden" name="duracion" value={duracionPedida ?? ''} />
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

        <BotonEnviar pendiente="Confirmando…">Confirmar turno</BotonEnviar>
      </form>

      <p className="text-sm text-texto-2">
        ¿Tenés cuenta? <Link href="/ingresar?volver=%2Fmis-turnos" className="font-semibold text-marca underline underline-offset-4">Ingresá</Link> y el turno queda en Mis turnos.
        ¿No tenés? <Link href="/registro" className="font-semibold text-marca underline underline-offset-4">Creá una cuenta</Link>.
      </p>
      <span className="sr-only">{textoCobro(ciudad.pais === 'ES' ? ['transferencia', 'efectivo'] : ['mercadopago'], ciudad.pais)}</span>
      <a href={volverA} className="inline-flex min-h-12 w-fit items-center text-base text-texto-2 underline underline-offset-4">Volver a los horarios</a>
    </main>
  );
}
