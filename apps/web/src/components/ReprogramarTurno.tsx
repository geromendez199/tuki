'use client';

import { useEffect, useState } from 'react';
import { disponibilidad, type SlotDisponible } from '@tuki/core/src/backend/reservas';
import { fechaDeInstante, horaLocal, importe } from '@/lib/publico';
import { fechaLarga, mensajeReserva } from '@/lib/reservas-web';
import { reprogramarAccion } from '@/lib/acciones';
import { type Moneda } from '@/lib/ciudad';
import { BotonEnviar } from '@/components/BotonEnviar';

export type CanchaOpcion = { id: string; nombre: string };

type Props = {
  codigo: string;
  zona: string;
  moneda: Moneda;
  /** Inicio actual del turno (ISO). La duración se mantiene. */
  inicia: string;
  duracionMinutos: number;
  recursoActual: CanchaOpcion;
  /** Canchas del mismo local y del mismo deporte, incluida la actual. */
  canchas: CanchaOpcion[];
  precioActualCentavos: number;
  /** Lo que ya pagó: la seña cobrada, si la hay. El servidor también descuenta cobros de saldo. */
  pagadoCentavos: number;
  /** Hasta cuándo se puede cambiar el turno (ISO), según cancelacion_horas del local. */
  plazoHasta: string;
};

const boton = 'inline-flex min-h-12 items-center justify-center rounded-sm px-5 text-base font-semibold disabled:opacity-60';
const campo = 'min-h-12 w-full rounded-sm border border-control-borde bg-superficie px-3 text-base text-texto';

/** Selector de nuevo día y horario libre. Los precios vienen del servidor (precio_turno prorrateado por duración). */
export function ReprogramarTurno(p: Props) {
  const [recursoId, setRecursoId] = useState(p.recursoActual.id);
  const [fecha, setFecha] = useState(() => fechaDeInstante(new Date(p.inicia), p.zona));
  const [elegido, setElegido] = useState<SlotDisponible | null>(null);
  const [intento, setIntento] = useState(0);
  const cancha = p.canchas.find((c) => c.id === recursoId) ?? p.recursoActual;
  const plazo = new Date(p.plazoHasta);

  return (
    <section aria-labelledby="reprogramar" className="flex flex-col gap-5 border-t border-linea pt-8">
      <h2 id="reprogramar" className="text-2xl font-bold text-texto">Cambiar horario</h2>
      <p className="max-w-prose text-base text-texto-2">
        Podés cambiarlo hasta el {fechaLarga(plazo, p.zona)}, a las <span className="tabular-nums">{horaLocal(plazo, p.zona)}</span>.
        Se mantiene la duración de tu turno ({p.duracionMinutos} min).
      </p>

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <label htmlFor="rep-cancha" className="text-sm font-medium text-texto-2">Cancha</label>
          <select
            id="rep-cancha"
            value={recursoId}
            onChange={(e) => {
              setRecursoId(e.target.value);
              setElegido(null);
            }}
            className={campo}
          >
            {p.canchas.map((c) => (
              <option key={c.id} value={c.id}>{c.nombre}{c.id === p.recursoActual.id ? ' (actual)' : ''}</option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="rep-fecha" className="text-sm font-medium text-texto-2">Día</label>
          <input
            id="rep-fecha"
            type="date"
            value={fecha}
            onChange={(e) => {
              if (!e.target.value) return;
              setFecha(e.target.value);
              setElegido(null);
            }}
            className={campo}
          />
        </div>
      </div>

      <Horarios
        key={`${recursoId}-${fecha}-${intento}`}
        recursoId={recursoId}
        fecha={fecha}
        duracion={p.duracionMinutos}
        zona={p.zona}
        moneda={p.moneda}
        pagado={p.pagadoCentavos}
        elegidoIso={elegido?.inicia.toISOString() ?? null}
        onElegir={setElegido}
        onReintentar={() => setIntento((n) => n + 1)}
      />

      {elegido ? (
        <div className="flex flex-col gap-4 rounded-sm border border-control-borde bg-superficie p-5">
          <h3 className="text-lg font-semibold text-texto">Así queda tu turno</h3>
          <dl className="grid grid-cols-[7rem_minmax(0,1fr)] gap-x-4 gap-y-3 sm:grid-cols-[9rem_minmax(0,1fr)]">
            <dt className="text-sm text-texto-2">Día y hora</dt>
            <dd className="text-base text-texto">
              {fechaLarga(elegido.inicia, p.zona)}, <span className="tabular-nums">{horaLocal(elegido.inicia, p.zona)}</span> a{' '}
              <span className="tabular-nums">{horaLocal(elegido.termina, p.zona)}</span>
            </dd>
            <dt className="text-sm text-texto-2">Cancha</dt>
            <dd className="text-base text-texto">{cancha.nombre}</dd>
            <dt className="text-sm text-texto-2">Importe del turno</dt>
            <dd className="text-base text-texto tabular-nums">
              {importe(elegido.precioCentavos, p.moneda)}
              {elegido.precioCentavos !== p.precioActualCentavos ? (
                <span className="text-texto-2"> (antes {importe(p.precioActualCentavos, p.moneda)})</span>
              ) : null}
            </dd>
            {p.pagadoCentavos > 0 ? (
              <>
                <dt className="text-sm text-texto-2">Seña pagada</dt>
                <dd className="text-base text-texto tabular-nums">{importe(p.pagadoCentavos, p.moneda)}</dd>
              </>
            ) : null}
            <dt className="text-sm text-texto-2">Saldo pendiente</dt>
            <dd className="text-base font-semibold text-texto tabular-nums">
              {importe(Math.max(elegido.precioCentavos - p.pagadoCentavos, 0), p.moneda)}
            </dd>
          </dl>
          <form action={reprogramarAccion} className="flex flex-col gap-3">
            <input type="hidden" name="codigo" value={p.codigo} />
            <input type="hidden" name="inicia" value={elegido.inicia.toISOString()} />
            <input type="hidden" name="recurso" value={recursoId} />
            <div>
              <BotonEnviar pendiente="Cambiando horario…">Confirmar nuevo horario</BotonEnviar>
            </div>
          </form>
        </div>
      ) : null}
    </section>
  );
}

type HorariosProps = {
  recursoId: string;
  fecha: string;
  duracion: number;
  zona: string;
  moneda: Moneda;
  pagado: number;
  elegidoIso: string | null;
  onElegir: (s: SlotDisponible) => void;
  onReintentar: () => void;
};

function Horarios({ recursoId, fecha, duracion, zona, moneda, pagado, elegidoIso, onElegir, onReintentar }: HorariosProps) {
  const [slots, setSlots] = useState<SlotDisponible[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let vivo = true;
    disponibilidad(recursoId, fecha, duracion)
      .then((lista) => {
        if (vivo) setSlots(lista);
      })
      .catch((e: unknown) => {
        if (vivo) setError(mensajeReserva(e));
      });
    return () => {
      vivo = false;
    };
  }, [recursoId, fecha, duracion]);

  if (error) {
    return (
      <div className="flex flex-col gap-3">
        <p role="alert" className="text-base text-error">{error}</p>
        <button type="button" onClick={onReintentar} className={`${boton} w-fit bg-marca text-sobre-marca`}>Reintentar</button>
      </div>
    );
  }
  if (!slots) return <p role="status" className="text-base text-texto-2">Buscando horarios libres…</p>;

  const libres = slots.filter((s) => s.disponible);
  if (libres.length === 0) {
    return <p className="text-base text-texto-2">No hay horarios libres ese día en esta cancha. Probá otro día u otra cancha.</p>;
  }

  return (
    <div className="flex flex-col gap-3">
      <h3 className="text-base font-semibold text-texto">Horarios libres</h3>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
        {libres.map((s) => {
          const key = s.inicia.toISOString();
          const activo = elegidoIso === key;
          const insuficiente = s.precioCentavos < pagado;
          return (
            <li key={key}>
              <button
                type="button"
                aria-pressed={activo}
                disabled={insuficiente}
                onClick={() => onElegir(s)}
                className={`flex min-h-12 w-full flex-col items-start justify-center rounded-sm border px-3 py-2 text-left disabled:opacity-50 ${
                  activo ? 'border-marca bg-marca text-sobre-marca' : 'border-control-borde bg-superficie text-texto hover:bg-marca-suave'
                }`}
              >
                <span className="text-base font-semibold tabular-nums">{horaLocal(s.inicia, zona)}</span>
                <span className={`text-sm tabular-nums ${activo ? 'text-sobre-marca' : 'text-texto-2'}`}>
                  {insuficiente ? 'Menos que lo pagado' : importe(s.precioCentavos, moneda)}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
