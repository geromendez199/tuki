import Link from 'next/link';
import { consultarReserva } from '@tuki/core/src/backend/reservas';
import { cancelarAccion } from '@/lib/acciones';
import { horaLocal, importe, obtenerLocalPorId } from '@/lib/publico';
import { type Moneda } from '@/lib/ciudad';
import { fechaLarga, plazoReprogramar, textoWhatsapp } from '@/lib/reservas-web';
import { BotonEnviar } from '@/components/BotonEnviar';
import { ReprogramarTurno } from '@/components/ReprogramarTurno';
import { CalificarTurno } from '@/components/CalificarTurno';
import { Icono } from '@/components/Icon';
import { Progreso } from '@/components/Progreso';
import { CopiarTexto } from './copiar';

export const metadata = { title: 'Tu reserva · Tuki', description: 'Comprobante de tu turno: cancha, horario, código y seña.', robots: { index: false, follow: false } };
type Busqueda = Record<string, string | string[] | undefined>;
const uno = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

const ETIQUETA_MEDIO: Record<string, string> = {
  mercado_pago: 'Mercado Pago',
  transferencia: 'Transferencia',
  efectivo: 'Efectivo en el local',
};

const ETIQUETA: Record<string, string> = {
  confirmed: 'Confirmada',
  pending_payment: 'Pendiente de confirmar el pago',
  cancelled: 'Cancelada',
  completed: 'Completada',
  no_show: 'No asististe',
  hold: 'Pendiente de confirmar',
};

export default async function PaginaReserva({ params, searchParams }: { params: Promise<{ codigo: string }>; searchParams: Promise<Busqueda> }) {
  const { codigo } = await params;
  const p = await searchParams;
  const r = await consultarReserva(codigo);
  if (!r) {
    return (
      <main className="mx-auto flex w-full max-w-(--tuki-ancho-lectura) flex-col gap-6 px-4 pt-6 pb-16 sm:px-6">
        <h1 className="text-[2.5rem] leading-[1.1] font-extrabold tracking-tight text-marca sm:text-5xl">No encontramos esa reserva</h1>
        <p className="text-base text-texto-2">Revisá el código. Está en el mensaje de confirmación.</p>
        <Link href="/reservar" className="inline-flex min-h-12 w-fit items-center rounded-sm bg-marca px-6 text-base font-semibold text-sobre-marca">
          Ver locales
        </Link>
      </main>
    );
  }

  const cancelable = r.estado === 'confirmed' || r.estado === 'pending_payment';
  const msg = textoWhatsapp({ local: r.local, recurso: r.recurso, inicia: r.inicia, direccion: r.direccion, codigo: r.codigo, zona: r.zona });
  const reciencreada = Boolean(uno(p.nueva));

  // Reprogramar: mismo plazo que cancelar (cancelacion_horas del local, medido desde el inicio original).
  // El reloj es del servidor; el servidor de la RPC vuelve a validar todo al confirmar.
  const local = cancelable ? await obtenerLocalPorId(r.venueId) : null;
  const plazo = local ? plazoReprogramar(r.inicia, local.cancelacionHoras) : null;
  const canchas = local ? local.recursos.filter((c) => c.categoriaId === r.categoriaId).map((c) => ({ id: c.id, nombre: c.nombre })) : [];
  const puedeReprogramar = Boolean(plazo && canchas.length > 0);
  const duracionMinutos = Math.round((r.termina.getTime() - r.inicia.getTime()) / 60_000);

  return (
    <main className="mx-auto flex w-full max-w-(--tuki-ancho-lectura) flex-col gap-10 px-4 pt-6 pb-16 sm:px-6">
      {r.estado === 'cancelled' ? null : <Progreso actual={4} />}

      <header className="flex flex-col gap-4">
        {reciencreada ? (
          <p role="status" className="inline-flex items-center gap-2 text-base font-semibold text-ok">
            <Icono nombre="ok" className="size-5" />
            Reserva confirmada.
          </p>
        ) : null}
        {uno(p.cancelada) ? <p role="status" className="text-base font-semibold text-texto">Reserva cancelada.</p> : null}
        {uno(p.reprogramada) ? <p role="status" className="text-base font-semibold text-ok">Turno reprogramado. Revisá el nuevo horario y el importe.</p> : null}
        {uno(p.error) ? <p role="alert" className="text-base text-error">{uno(p.error)}</p> : null}

        <h1 className="text-[2.5rem] leading-[1.1] font-extrabold tracking-tight text-marca sm:text-5xl">Tu código de reserva</h1>

        <div className="flex flex-col gap-5 rounded-sm border border-control-borde bg-superficie p-5 sm:p-6">
          <p
            className="text-[2.5rem] leading-none font-extrabold tracking-[0.08em] text-marca tabular-nums sm:text-5xl"
            aria-label={`Código ${r.codigo.split('').join(' ')}`}
          >
            {r.codigo}
          </p>
          <CopiarTexto texto={r.codigo} etiqueta="Copiar código" confirmacion="Código copiado." />
        </div>

        <p className="text-base text-texto">Estado: <span className="font-semibold">{ETIQUETA[r.estado] ?? r.estado}</span></p>
      </header>

      <section aria-labelledby="datos" className="flex flex-col gap-4">
        <h2 id="datos" className="text-2xl font-bold text-texto">Tu turno</h2>
        <dl className="grid grid-cols-[7rem_minmax(0,1fr)] gap-x-4 gap-y-4 border-t border-linea pt-4 sm:grid-cols-[9rem_minmax(0,1fr)]">
          <dt className="text-sm text-texto-2">Local</dt>
          <dd className="text-base text-texto">{r.local}</dd>
          <dt className="text-sm text-texto-2">Cancha</dt>
          <dd className="text-base text-texto">{r.recurso}</dd>
          <dt className="text-sm text-texto-2">Día y hora</dt>
          <dd className="text-base text-texto">
            {fechaLarga(r.inicia, r.zona)}, <span className="tabular-nums">{horaLocal(r.inicia, r.zona)}</span> a <span className="tabular-nums">{horaLocal(r.termina, r.zona)}</span>
          </dd>
          {r.direccion ? (
            <>
              <dt className="text-sm text-texto-2">Dirección</dt>
              <dd className="text-base text-texto">{r.direccion}</dd>
            </>
          ) : null}
          <dt className="text-sm text-texto-2">Total</dt>
          <dd className="text-base font-semibold text-texto tabular-nums">{importe(r.montoTotalCentavos, r.moneda as Moneda)}</dd>
          {r.montoSenaCentavos > 0 && !r.senaCobrada && r.estado !== 'cancelled' && !r.cobro ? (
            <>
              <dt className="text-sm text-texto-2">Seña</dt>
              <dd className="text-base text-texto">
                <span className="font-semibold tabular-nums">{importe(r.montoSenaCentavos, r.moneda as Moneda)}</span>. Coordiná con el local por WhatsApp.
              </dd>
            </>
          ) : null}
        </dl>
        <Link href="/mis-turnos" className="inline-flex min-h-12 w-fit items-center text-base font-semibold text-marca underline underline-offset-4">Ver todos mis turnos</Link>
      </section>

      {r.cobro && r.montoSenaCentavos > 0 ? (
        <section aria-labelledby="sena" className="flex flex-col gap-4 rounded-sm border border-control-borde bg-superficie p-5 sm:p-6">
          <h2 id="sena" className="text-2xl font-bold text-texto">Pagá la seña</h2>
          <p className="text-base text-texto">
            {r.cobro.proveedor === 'efectivo' ? 'Pagá' : 'Transferí'} <span className="font-semibold tabular-nums">{importe(r.montoSenaCentavos, r.moneda as Moneda)}</span> {r.cobro.proveedor === 'efectivo' ? 'en el local' : 'para confirmar tu turno'}.
          </p>
          <dl className="grid grid-cols-[7rem_minmax(0,1fr)] gap-x-4 gap-y-3 border-t border-linea pt-4 sm:grid-cols-[9rem_minmax(0,1fr)]">
            <dt className="text-sm text-texto-2">Medio</dt>
            <dd className="text-base text-texto">{ETIQUETA_MEDIO[r.cobro.proveedor] ?? r.cobro.proveedor}</dd>
            {r.cobro.referencia ? (
              <>
                <dt className="text-sm text-texto-2">Alias o CBU</dt>
                <dd className="text-base font-semibold break-all text-texto">{r.cobro.referencia}</dd>
              </>
            ) : null}
          </dl>
          {r.cobro.referencia ? <CopiarTexto texto={r.cobro.referencia} etiqueta="Copiar alias" confirmacion="Alias copiado." /> : null}
          {r.whatsapp ? (
            <a
              href={`https://wa.me/${r.whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(`Hola, reservé el turno ${r.codigo} (${fechaLarga(r.inicia, r.zona)}, ${horaLocal(r.inicia, r.zona)}). Te comparto el comprobante de la seña.`)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-12 w-fit items-center rounded-sm bg-marca px-6 text-base font-semibold text-sobre-marca focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-marca"
            >
              Avisar al local por WhatsApp
            </a>
          ) : null}
        </section>
      ) : null}

      <section aria-labelledby="wa" className="flex flex-col gap-4">
        <h2 id="wa" className="text-2xl font-bold text-texto">Mensaje para WhatsApp</h2>
        <pre className="whitespace-pre-wrap rounded-sm border border-linea bg-superficie p-4 font-sans text-base leading-6 text-texto">{msg}</pre>
        <CopiarTexto texto={msg} etiqueta="Copiar mensaje para WhatsApp" confirmacion="Mensaje copiado." />
      </section>

      {puedeReprogramar && plazo ? (
        <ReprogramarTurno
          codigo={r.codigo}
          zona={r.zona}
          moneda={r.moneda as Moneda}
          inicia={r.inicia.toISOString()}
          duracionMinutos={duracionMinutos}
          recursoActual={{ id: r.recursoId, nombre: r.recurso }}
          canchas={canchas}
          precioActualCentavos={r.montoTotalCentavos}
          pagadoCentavos={r.senaCobrada ? r.montoSenaCentavos : 0}
          plazoHasta={plazo.toISOString()}
        />
      ) : null}

      <CalificarTurno estado={r.estado} codigo={r.codigo} nombreLocal={r.local} />

      {cancelable ? (
        <section aria-labelledby="cancelar" className="flex flex-col gap-4 border-t border-linea pt-8">
          <h2 id="cancelar" className="text-2xl font-bold text-texto">Cancelar turno</h2>
          <p className="max-w-prose text-base text-texto-2">Se puede cancelar hasta el plazo del local. Si ya pasó, el servidor lo rechaza.</p>
          <form action={cancelarAccion}>
            <input type="hidden" name="codigo" value={r.codigo} />
            <BotonEnviar pendiente="Cancelando…" variante="peligro">Cancelar mi turno</BotonEnviar>
          </form>
        </section>
      ) : null}
    </main>
  );
}
