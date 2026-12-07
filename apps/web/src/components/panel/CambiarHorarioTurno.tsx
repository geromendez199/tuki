'use client';

import { useEffect, useState } from 'react';
import { BOTON_PRIMARIO, BOTON_SECUNDARIO, CAMPO, ETIQUETA } from './datos';
import { cambiarHorarioTurno, listarHorarios } from '@/lib/api/panel';
import { fechaDeInstante, importe } from '@/lib/publico';
import type { FichaLocal, Turno } from '@/types/panel';

type Libre = { iniciaEn: string; hora: string; precioCentavos: number; disponible: boolean };

/** Mueve un turno existente a otro horario o cancha. El servidor recalcula el importe y rechaza lo que no cuadra. */
export function CambiarHorarioTurno({ ficha, turno, onCerrar, onHecho }: { ficha: FichaLocal; turno: Turno; onCerrar: () => void; onHecho: () => void }) {
  const [canchaId, setCanchaId] = useState(turno.canchaId);
  const [fecha, setFecha] = useState(() => fechaDeInstante(new Date(turno.iniciaEn), ficha.zonaHoraria));
  const [elegido, setElegido] = useState<Libre | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const duracion = Math.round((new Date(turno.terminaEn).getTime() - new Date(turno.iniciaEn).getTime()) / 60_000);

  const confirmar = async () => {
    if (!elegido) return;
    setEnviando(true);
    setError(null);
    try {
      await cambiarHorarioTurno(turno, { iniciaEn: elegido.iniciaEn, canchaId });
      onHecho();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No pudimos cambiar el horario. Probá de nuevo.');
      setEnviando(false);
    }
  };

  return (
    <section aria-label="Cambiar horario del turno" className="flex flex-col gap-4 rounded-2xl border border-linea p-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <label htmlFor="cambio-cancha" className={ETIQUETA}>Cancha</label>
          <select id="cambio-cancha" value={canchaId} onChange={(e) => { setCanchaId(e.target.value); setElegido(null); }} className={CAMPO}>
            {ficha.canchas.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
          </select>
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="cambio-fecha" className={ETIQUETA}>Día</label>
          <input id="cambio-fecha" type="date" value={fecha} onChange={(e) => { if (e.target.value) { setFecha(e.target.value); setElegido(null); } }} className={CAMPO} />
        </div>
      </div>

      <Libres key={`${canchaId}-${fecha}`} ficha={ficha} canchaId={canchaId} fecha={fecha} duracion={duracion} elegido={elegido} onElegir={setElegido} />

      {elegido ? (
        <div className="flex flex-col gap-3">
          <p className="text-base text-texto">
            Pasa a las <span className="font-semibold tabular-nums">{elegido.hora}</span> · importe del turno{' '}
            <span className="font-semibold tabular-nums">{importe(elegido.precioCentavos, ficha.moneda)}</span>
          </p>
          <p className="text-sm text-texto-2">Antes de confirmar, revisá el saldo: si el nuevo importe no cubre lo ya cobrado, el servidor lo rechaza.</p>
        </div>
      ) : null}

      {error ? <p role="alert" className="text-base text-error">{error}</p> : null}

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <button type="button" onClick={onCerrar} disabled={enviando} className={BOTON_SECUNDARIO}>No cambiar</button>
        <button type="button" onClick={confirmar} disabled={!elegido || enviando} className={BOTON_PRIMARIO}>
          {enviando ? 'Cambiando…' : 'Confirmar nuevo horario'}
        </button>
      </div>
    </section>
  );
}

function Libres({ ficha, canchaId, fecha, duracion, elegido, onElegir }: {
  ficha: FichaLocal; canchaId: string; fecha: string; duracion: number; elegido: Libre | null; onElegir: (l: Libre) => void;
}) {
  const [libres, setLibres] = useState<Libre[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let vivo = true;
    listarHorarios(ficha, canchaId, fecha, duracion)
      .then((lista) => {
        if (vivo) setLibres(lista.filter((h) => h.disponible));
      })
      .catch((e: unknown) => {
        if (vivo) setError(e instanceof Error ? e.message : 'No pudimos cargar los horarios.');
      });
    return () => {
      vivo = false;
    };
  }, [ficha, canchaId, fecha, duracion, version]);

  if (error) {
    return (
      <div className="flex flex-col gap-3">
        <p role="alert" className="text-base text-error">{error}</p>
        <button type="button" onClick={() => { setError(null); setVersion((v) => v + 1); }} className={BOTON_SECUNDARIO}>Reintentar</button>
      </div>
    );
  }
  if (!libres) return <p role="status" className="text-base text-texto-2">Buscando horarios libres…</p>;
  if (libres.length === 0) return <p className="text-base text-texto-2">No hay horarios libres ese día en esta cancha.</p>;

  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {libres.map((h) => {
        const activo = elegido?.iniciaEn === h.iniciaEn;
        return (
          <li key={h.iniciaEn}>
            <button
              type="button"
              aria-pressed={activo}
              onClick={() => onElegir(h)}
              className={`flex min-h-12 w-full flex-col items-start justify-center rounded-sm border px-3 py-2 text-left ${activo ? 'border-marca bg-marca text-sobre-marca' : 'border-control-borde bg-superficie text-texto hover:bg-marca-suave'}`}
            >
              <span className="text-base font-semibold tabular-nums">{h.hora}</span>
              <span className={`text-sm tabular-nums ${activo ? 'text-sobre-marca' : 'text-texto-2'}`}>{importe(h.precioCentavos, ficha.moneda)}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
