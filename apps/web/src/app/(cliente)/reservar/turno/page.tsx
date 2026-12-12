import Link from 'next/link';
import { BotonEnviar } from '@/components/BotonEnviar';
import { Icono } from '@/components/Icon';
import { Progreso } from '@/components/Progreso';
import { CabeceraBloque } from '@/components/cartel/CabeceraBloque';
import { BotonEnlace } from '@/components/cartel/Boton';
import { disponibilidad } from '@tuki/core/src/backend/reservas';
import { reservarAccion } from '@/lib/acciones';
import { fechaDeInstante, fechaLocal, horaLocal, importe, obtenerLocalActual } from '@/lib/publico';
import { fechaLarga } from '@/lib/reservas-web';
import { ciudadOIr } from '@/lib/ciudad-servidor';
import { SesionOculta } from '@/components/SesionOculta';
import { modoCobro } from '@/lib/pagos';

export const metadata = { title: 'Confirmá tu turno · Tuki', description: 'Revisá el horario y el precio, y confirmá tu turno con tu WhatsApp.', robots: { index: false, follow: false } };
type Busqueda = Record<string, string | string[] | undefined>;
const uno = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
const campo = 'ct-campo';
const etiqueta = 'ct-etiqueta';

/** Pasos Datos y Confirmar: datos de contacto y confirmación del turno en un solo envío. */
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
      <main className="flex w-full flex-col pb-16">
        <CabeceraBloque compacta ancho="lectura" titulo="Ese horario ya no está disponible" subtitulo="Puede que alguien lo haya reservado o que el día ya no coincida. Elegí otro turno." />
        <div className="mx-auto flex w-full max-w-(--tuki-ancho-lectura) flex-col gap-6 px-4 pt-8 sm:px-6">
          <BotonEnlace href={volverA} sombra className="w-fit">Volver a los horarios</BotonEnlace>
        </div>
      </main>
    );
  }

  return (
    <main className="flex w-full flex-col pb-16">
      <CabeceraBloque
        compacta
        ancho="lectura"
        antes={<Progreso actual={1} className="mb-4" />}
        titulo="Confirmá tu turno"
        subtitulo={
          <div className="ct-resumen mt-2">
            <p className="font-semibold text-sobre-bloque">
              {fechaLarga(slot.inicia, ciudad.zona)}, <span className="tabular-nums">{horaLocal(slot.inicia, ciudad.zona)}</span>
              <span className="font-normal text-sobre-bloque-2"> · turno de {Math.round((slot.termina.getTime() - slot.inicia.getTime()) / 60000)} minutos</span>
            </p>
            <p>
              Total del turno: <span className="font-semibold tabular-nums text-bloque-acento">{importe(slot.precioCentavos, ciudad.moneda)}</span>
            </p>
          </div>
        }
      />

      <div className="mx-auto flex w-full max-w-(--tuki-ancho-lectura) flex-col gap-10 px-4 pt-8 sm:px-6">
        <p className="flex items-start gap-2 text-sm text-texto-2">
          <Icono nombre="ok" className="mt-0.5 size-4 shrink-0" />
          Al confirmar, el turno queda reservado a tu nombre. Si el local pide seña, te la mostramos en el comprobante.
        </p>

        {error ? <p role="alert" className="rounded-sm border-2 border-error bg-error-suave px-4 py-3 text-base text-error">{error}</p> : null}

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
            <p id="telefono-ayuda" className="ct-ayuda">Con código de área. Ahí te llega el código de reserva.</p>
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="email" className={etiqueta}>Email (opcional)</label>
            <input id="email" name="email" type="email" inputMode="email" autoComplete="email" spellCheck={false} className={campo} />
          </div>

          <p className="border-t border-linea pt-4 text-sm text-texto-2" data-cobro={cobro.tipo}>{cobro.mensaje}</p>

          <BotonEnviar pendiente="Confirmando…" sombra>Confirmar turno</BotonEnviar>
        </form>

        <p className="text-sm text-texto-2">
          ¿Tenés cuenta? <Link href="/ingresar?volver=%2Fmis-turnos" className="font-semibold text-marca underline underline-offset-4">Ingresá</Link> y el turno queda en Mis turnos.
          ¿No tenés? <Link href="/registro" className="font-semibold text-marca underline underline-offset-4">Creá una cuenta</Link>.
        </p>
        <a href={volverA} className="inline-flex min-h-12 w-fit items-center text-base text-texto-2 underline underline-offset-4">Volver a los horarios</a>
      </div>
    </main>
  );
}
