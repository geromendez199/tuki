import { Icono } from '@/components/Icon';

const CARD =
  'group flex min-h-[20rem] flex-col justify-between gap-10 overflow-hidden rounded-[28px] border border-linea bg-superficie p-8 shadow-[0_8px_30px_rgb(0,0,0,0.04)] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-[1.01] md:p-10';

const CHIP = 'inline-flex min-h-10 items-center rounded-full border border-linea px-4 text-sm font-medium text-texto';

export function Caracteristicas() {
  return (
    <section aria-labelledby="caracteristicas" className="mx-auto w-full max-w-(--tuki-ancho-escritorio) px-4 py-24 sm:px-6 md:py-36 lg:px-8">
      <div className="mx-auto flex max-w-3xl flex-col items-center gap-6 text-center">
        <h2 id="caracteristicas" className="text-4xl leading-[1.05] font-bold tracking-[-0.03em] text-balance text-texto md:text-6xl">
          Todo lo que pasa antes y después de jugar.
        </h2>
        <p className="max-w-2xl text-lg leading-relaxed text-texto-2 md:text-xl">
          Reservar, avisar al equipo y cargar el local, <strong className="font-semibold text-texto">en una sola app</strong>.
        </p>
      </div>

      <ul className="mt-20 grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-6">
        {/* Fila 1: 2 + 1 */}
        <li className={`${CARD} md:col-span-2`}>
          <div className="flex flex-col gap-3">
            <h3 className="text-2xl font-semibold tracking-tight text-texto">Turnos que no se pisan</h3>
            <p className="max-w-prose text-base leading-relaxed text-texto-2">
              Mientras elegís, el horario queda <strong className="font-semibold text-texto">reservado para vos</strong>. Nadie más lo puede tomar.
            </p>
          </div>
          <ul aria-hidden="true" className="flex flex-wrap gap-2">
            <li className={CHIP}>18:00 · Libre</li>
            <li className={`${CHIP} border-acento bg-acento text-sobre-acento`}>19:00 · Reservado</li>
            <li className={CHIP}>20:00 · Libre</li>
            <li className={CHIP}>21:00 · Libre</li>
          </ul>
        </li>
        <li className={CARD}>
          <div className="flex flex-col gap-3">
            <h3 className="text-2xl font-semibold tracking-tight text-texto">Compartí tu turno</h3>
            <p className="max-w-prose text-base leading-relaxed text-texto-2">
              Mandá el enlace a tu equipo por WhatsApp. <strong className="font-semibold text-texto">Vence al terminar</strong> el turno.
            </p>
          </div>
          <span aria-hidden="true" className="inline-flex w-fit items-center gap-2 rounded-full bg-ok-suave px-4 py-2 text-sm font-medium text-ok">
            <Icono nombre="whatsapp" className="size-4" />
            Enlace listo
          </span>
        </li>

        {/* Fila 2: 1 + 2 */}
        <li className={CARD}>
          <div className="flex flex-col gap-3">
            <h3 className="text-2xl font-semibold tracking-tight text-texto">Buscá equipo o rival</h3>
            <p className="max-w-prose text-base leading-relaxed text-texto-2">
              Publicá una búsqueda. <strong className="font-semibold text-texto">Tu teléfono sólo se comparte</strong> cuando aceptás.
            </p>
          </div>
          <span aria-hidden="true" className={`${CHIP} w-fit`}>Busca 2 jugadores · Martes 21:00</span>
        </li>
        <li className={`${CARD} md:col-span-2`}>
          <div className="flex flex-col gap-3">
            <h3 className="text-2xl font-semibold tracking-tight text-texto">Torneos con cupos reales</h3>
            <p className="max-w-prose text-base leading-relaxed text-texto-2">
              Inscribí a tu equipo en el torneo de tu nivel y <strong className="font-semibold text-texto">mirá los cupos libres</strong> antes de anotarte.
            </p>
          </div>
          <div role="img" aria-label="Ejemplo: 6 de 8 cupos ocupados" className="flex flex-col gap-3">
            <div className="h-2 w-full overflow-hidden rounded-full bg-superficie-hundida">
              <div className="h-full w-3/4 rounded-full bg-marca" />
            </div>
            <p aria-hidden="true" className="text-sm text-texto-2">Ejemplo: 6 de 8 cupos ocupados</p>
          </div>
        </li>

        {/* Fila 3: 2 + 1 */}
        <li className={`${CARD} md:col-span-2`}>
          <div className="flex flex-col gap-3">
            <h3 className="text-2xl font-semibold tracking-tight text-texto">Tu local, en un mismo lugar</h3>
            <p className="max-w-prose text-base leading-relaxed text-texto-2">
              Ubicación, WhatsApp, servicios, fotos y canchas con precio. <strong className="font-semibold text-texto">Lo cargás vos</strong> y lo editás cuando quieras.
            </p>
          </div>
          <ul aria-hidden="true" className="flex flex-wrap gap-2">
            <li className={CHIP}>Ubicación</li>
            <li className={CHIP}>WhatsApp</li>
            <li className={CHIP}>Vestuarios</li>
            <li className={CHIP}>Canchas y precios</li>
          </ul>
        </li>
        <li className={CARD}>
          <div className="flex flex-col gap-3">
            <h3 className="text-2xl font-semibold tracking-tight text-texto">Dos países, cada uno con su moneda</h3>
            <p className="max-w-prose text-base leading-relaxed text-texto-2">
              Rafaela en <strong className="font-semibold text-texto">pesos</strong> y Madrid en <strong className="font-semibold text-texto">euros</strong>.
            </p>
          </div>
          <ul aria-hidden="true" className="flex flex-wrap gap-2">
            <li className={CHIP}>ARS · Rafaela</li>
            <li className={CHIP}>EUR · Madrid</li>
          </ul>
        </li>
      </ul>
    </section>
  );
}
