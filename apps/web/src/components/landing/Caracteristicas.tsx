import { Icono } from '@/components/Icon';

const TARJETAS = [
  {
    icono: 'calendario',
    titulo: 'Turnos que no se pisan',
    texto: 'Mientras elegís un horario, queda reservado para vos. Nadie más lo puede tomar en ese momento.',
    detalle: 'Reserva de 7 minutos',
    grande: true,
  },
  {
    icono: 'whatsapp',
    titulo: 'Compartí tu turno',
    texto: 'Mandá el enlace del turno a tu equipo por WhatsApp.',
    detalle: 'Vence al terminar el turno',
  },
  {
    icono: 'equipo',
    titulo: 'Buscá equipo o rival',
    texto: 'Publicá una búsqueda y aceptá a quien te interese. Tu teléfono sólo se comparte cuando aceptás.',
    detalle: 'Sin teléfonos públicos',
  },
  {
    icono: 'torneo',
    titulo: 'Torneos con cupos reales',
    texto: 'Inscribí a tu equipo al torneo de tu nivel y mirá los cupos libres.',
    detalle: 'Cupos actualizados',
    grande: true,
  },
  {
    icono: 'local',
    titulo: 'Tu local, en un mismo lugar',
    texto: 'Ubicación, WhatsApp, servicios, fotos, logo y canchas con precio. Vos lo cargás y lo editás cuando quieras.',
    detalle: 'Canchas y precios propios',
    grande: true,
  },
  {
    icono: 'ciudades',
    titulo: 'Dos países, cada uno con su moneda',
    texto: 'Rafaela en pesos y Madrid en euros. Cada ciudad tiene su horario.',
    detalle: 'ARS · EUR',
  },
] as const;

export function Caracteristicas() {
  return (
    <section aria-labelledby="caracteristicas" className="mx-auto w-full max-w-(--tuki-ancho-escritorio) px-4 py-16 sm:px-6 md:py-24 lg:px-8">
      <div className="flex max-w-prose flex-col gap-3">
        <h2 id="caracteristicas" className="text-2xl font-semibold tracking-tight text-texto md:text-3xl">Todo lo que pasa antes y después de jugar</h2>
        <p className="text-base leading-relaxed text-texto-2">Reservar, avisar al equipo y cargar el local en una sola app.</p>
      </div>
      <ul className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
        {TARJETAS.map((t) => (
          <li
            key={t.titulo}
            className={`flex min-w-0 flex-col gap-4 rounded-sm border border-linea bg-superficie p-6 shadow-sm md:p-8 ${'grande' in t && t.grande ? 'md:col-span-2' : ''}`}
          >
            <span className="inline-flex size-12 items-center justify-center rounded-sm bg-marca-suave text-sobre-marca-suave">
              <Icono nombre={t.icono} className="size-6" />
            </span>
            <h3 className="text-lg font-medium text-texto">{t.titulo}</h3>
            <p className="max-w-prose text-base leading-relaxed text-texto-2">{t.texto}</p>
            <p className="mt-auto inline-flex w-fit items-center rounded-sm bg-ok-suave px-2 py-1 text-sm font-medium text-ok">{t.detalle}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
