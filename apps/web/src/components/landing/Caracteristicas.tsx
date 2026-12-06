import { Icono } from '@/components/Icon';
import { Revelar } from './Revelar';
import { SeccionEncabezado } from './SeccionEncabezado';
import { HorariosEjemplo } from './MicrosBento';
import { BusquedasReales, TorneoReal } from './BentoDatos';
import type { BusquedaPublica, TorneoPublico } from '@/lib/publico';

const CARD =
  'group flex min-h-[20rem] h-full flex-col justify-between gap-10 overflow-hidden rounded-[28px] border border-linea bg-superficie p-8 shadow-[0_8px_30px_rgb(0,0,0,0.04)] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-[1.01] md:p-10';

const CHIP = 'inline-flex min-h-11 items-center rounded-full border border-linea px-4 text-sm font-medium text-texto';

type TarjetaProps = { titulo: string; children: React.ReactNode; extra?: React.ReactNode; ancho?: 1 | 2; retraso?: number };

/** Tarjeta del bento: titular, texto y un elemento visual o interactivo abajo. */
function Tarjeta({ titulo, children, extra, ancho = 1, retraso = 0 }: TarjetaProps) {
  return (
    <Revelar as="li" retraso={retraso} className={ancho === 2 ? 'md:col-span-2' : ''}>
      <div className={CARD}>
        <div className="flex flex-col gap-3">
          <h3 className="text-2xl font-semibold tracking-tight text-texto">{titulo}</h3>
          <p className="max-w-prose text-base leading-relaxed text-texto-2">{children}</p>
        </div>
        {extra}
      </div>
    </Revelar>
  );
}

type CaracteristicasProps = { torneo: TorneoPublico | null; busquedas: BusquedaPublica[] };

export function Caracteristicas({ torneo, busquedas }: CaracteristicasProps) {
  return (
    <section aria-labelledby="caracteristicas" className="mx-auto w-full max-w-(--tuki-ancho-escritorio) px-4 py-24 sm:px-6 md:py-36 lg:px-8">
      <SeccionEncabezado id="caracteristicas" titulo="Todo lo que pasa antes y después de jugar.">
        Reservar, avisar al equipo y cargar el local, <strong className="font-semibold text-texto">en una sola app</strong>.
      </SeccionEncabezado>

      <ul className="mt-20 grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-6">
        <Tarjeta
          ancho={2}
          titulo="Turnos que no se pisan"
          extra={<HorariosEjemplo />}
        >
          Mientras elegís, el horario queda <strong className="font-semibold text-texto">reservado para vos</strong>. Nadie más lo puede tomar.
        </Tarjeta>
        <Tarjeta
          titulo="Compartí tu turno"
          retraso={80}
          extra={
            <span className="inline-flex w-fit items-center gap-2 rounded-full bg-ok-suave px-4 py-2 text-sm font-medium text-ok">
              <Icono nombre="whatsapp" className="size-4"/>
              Enlace listo
            </span>
          }
        >
          Mandá el enlace a tu equipo por WhatsApp. <strong className="font-semibold text-texto">Vence al terminar</strong> el turno.
        </Tarjeta>

        <Tarjeta
          titulo="Buscá equipo o rival"
          extra={<BusquedasReales busquedas={busquedas} />}
        >
          Publicá una búsqueda. <strong className="font-semibold text-texto">Tu teléfono sólo se comparte</strong> cuando aceptás.
        </Tarjeta>
        <Tarjeta
          ancho={2}
          titulo="Torneos con cupos reales"
          retraso={80}
          extra={<TorneoReal torneo={torneo} />}
        >
          Inscribí a tu equipo en el torneo de tu nivel y <strong className="font-semibold text-texto">mirá los cupos libres</strong> antes de anotarte.
        </Tarjeta>

        <Tarjeta
          ancho={2}
          titulo="Tu local, en un mismo lugar"
          extra={
            <ul aria-label="Lo que carga el local" className="flex flex-wrap gap-2">
              <li className={CHIP}>Ubicación</li>
              <li className={CHIP}>WhatsApp</li>
              <li className={CHIP}>Vestuarios</li>
              <li className={CHIP}>Canchas y precios</li>
            </ul>
          }
        >
          Ubicación, WhatsApp, servicios, fotos y canchas con precio. <strong className="font-semibold text-texto">Lo cargás vos</strong> y lo editás cuando quieras.
        </Tarjeta>
        <Tarjeta
          titulo="Dos países, cada uno con su moneda"
          retraso={80}
          extra={
            <ul aria-label="Ciudades" className="flex flex-wrap gap-2">
              <li className={CHIP}>ARS · Rafaela</li>
              <li className={CHIP}>EUR · Madrid</li>
            </ul>
          }
        >
          Rafaela en <strong className="font-semibold text-texto">pesos</strong> y Madrid en <strong className="font-semibold text-texto">euros</strong>.
        </Tarjeta>
      </ul>
    </section>
  );
}
