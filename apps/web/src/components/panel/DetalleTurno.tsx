'use client';

import { useState } from 'react';
import { BOTON_PRIMARIO, BOTON_SECUNDARIO, CAMPO, DIAS, ESTADO_CLASE, ETIQUETA, ETIQUETA_ESTADO, MEDIOS, MEDIO_ETIQUETA, fechaLarga, horaDeMinutos } from './datos';
import { usePanel } from './PanelProvider';
import { useConsulta } from './useConsulta';
import {
  convertirEnTurnoFijo,
  crearEnlaceTurno,
  listarTurnosFijos,
  liberarFechaTurnoFijo,
  SEMANAS_ABONO,
  type EstadoDestino,
  type SemanasAbono,
} from '@/lib/api/panel';
import { importe } from '@/lib/publico';
import { ErrorPanel, type FichaLocal, type MedioCobro, type Turno } from '@/types/panel';

const HECHO: Record<EstadoDestino, string> = {
  confirmado: 'Turno confirmado',
  completado: 'Turno marcado como completado',
  ausente: 'Turno marcado como "no vino"',
  cancelado: 'Turno cancelado',
};

/** Detalle de un turno con las acciones que el servidor admite para su estado. */
export function DetalleTurno({
  ficha,
  turno: inicial,
  onCerrar,
  onCambio,
}: {
  ficha: FichaLocal;
  turno: Turno;
  onCerrar: () => void;
  /** Avisa a la agenda que cambió algún turno o abono. */
  onCambio: () => void;
}) {
  const { cambiarEstado, registrarSena, avisar } = usePanel();
  const [turno, setTurno] = useState(inicial);
  const [medio, setMedio] = useState<MedioCobro>('efectivo');
  const [ocupado, setOcupado] = useState(false);
  const [porCancelar, setPorCancelar] = useState(false);
  const [porLiberar, setPorLiberar] = useState(false);
  const [verAbono, setVerAbono] = useState(false);
  const [semanas, setSemanas] = useState<SemanasAbono>(8);
  const abono = useConsulta(
    () => (verAbono && turno.recurringId ? listarTurnosFijos(ficha).then((l) => l.find((x) => x.id === turno.recurringId) ?? null) : Promise.resolve(null)),
    JSON.stringify([verAbono, turno.recurringId]),
  );
  const [error, setError] = useState<string | null>(null);
  const [enlace, setEnlace] = useState<string | null>(null);
  const [compartiendo, setCompartiendo] = useState(false);

  const compartir = async () => {
    setCompartiendo(true);
    setError(null);
    try {
      setEnlace(await crearEnlaceTurno(turno.id));
    } catch (err) {
      setError(err instanceof ErrorPanel ? err.message : 'No pudimos crear el enlace. Probá de nuevo.');
    } finally {
      setCompartiendo(false);
    }
  };

  const ejecutar = async (accion: () => Promise<Turno>, hecho: string, cerrar: boolean) => {
    if (ocupado) return;
    setOcupado(true);
    setError(null);
    try {
      const t = await accion();
      setTurno(t);
      avisar(hecho);
      if (cerrar) onCerrar();
    } catch (err) {
      setError(err instanceof ErrorPanel ? err.message : 'No pudimos guardar el cambio. Probá de nuevo.');
    } finally {
      setOcupado(false);
      setPorCancelar(false);
    }
  };

  const pasarA = (estado: EstadoDestino) => ejecutar(() => cambiarEstado(turno, estado), HECHO[estado], estado === 'cancelado');

  const liberarFecha = async () => {
    if (ocupado) return;
    if (!porLiberar) return setPorLiberar(true);
    setOcupado(true);
    setError(null);
    try {
      await liberarFechaTurnoFijo(turno.id);
      setTurno({ ...turno, estado: 'cancelado' });
      avisar('Fecha liberada. El resto del abono sigue igual');
      onCambio();
      onCerrar();
    } catch (err) {
      setError(err instanceof ErrorPanel ? err.message : 'No pudimos liberar la fecha. Probá de nuevo.');
    } finally {
      setOcupado(false);
      setPorLiberar(false);
    }
  };

  const convertir = async () => {
    if (ocupado) return;
    setOcupado(true);
    setError(null);
    try {
      const turnoFijoId = await convertirEnTurnoFijo(turno.id, semanas);
      setTurno({ ...turno, recurringId: turnoFijoId });
      avisar(`Turno fijo creado para ${semanas} semanas`);
      onCambio();
    } catch (err) {
      setError(err instanceof ErrorPanel ? err.message : 'No pudimos convertir el turno. Probá de nuevo.');
    } finally {
      setOcupado(false);
    }
  };
  const saldo = turno.totalCentavos - (turno.senaCobrada ? turno.senaCentavos : 0);
  const cancelable = turno.estado === 'pendiente' || turno.estado === 'confirmado';

  return (
    <div aria-busy={ocupado} className="flex flex-col gap-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-lg font-semibold tracking-tight text-texto">{turno.cliente}</p>
          <p className="text-base text-texto-2 tabular-nums">{turno.hora} · {turno.cancha}</p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-2">
          <span className={`rounded-full px-3 py-1 text-sm font-medium ${ESTADO_CLASE[turno.estado]}`}>{ETIQUETA_ESTADO[turno.estado]}</span>
          {turno.recurringId ? <span className="rounded-full border border-control-borde px-3 py-1 text-sm font-medium text-texto">Turno fijo</span> : null}
        </div>
      </div>

      <dl className="divide-y divide-linea rounded-2xl border border-linea">
        {[
          ['Código', turno.codigo],
          ['Teléfono', turno.telefono ?? 'Sin teléfono'],
          ['Total', importe(turno.totalCentavos, ficha.moneda)],
          ['Seña', turno.senaCentavos > 0 ? `${importe(turno.senaCentavos, ficha.moneda)} · ${turno.senaCobrada ? 'cobrada' : 'sin cobrar'}` : 'No pide seña'],
          ['Queda por cobrar', importe(saldo, ficha.moneda)],
        ].map(([clave, valor]) => (
          <div key={clave} className="flex min-h-11 items-center justify-between gap-4 px-4 py-2.5">
            <dt className="text-sm text-texto-2">{clave}</dt>
            <dd className="text-base text-texto tabular-nums">{valor}</dd>
          </div>
        ))}
      </dl>
      <p className="-mt-2 text-sm text-texto-2">El saldo no descuenta cobros ya registrados en Caja: el servidor los valida al cobrar.</p>

      {error ? <p role="alert" className="text-sm text-error">{error}</p> : null}

      {turno.estado === 'pendiente' || turno.estado === 'confirmado' ? (
        <div className="flex flex-col gap-3">
          {enlace ? (
            <>
              <p className="text-sm text-texto">Enlace del turno para el cliente (vale hasta que termine):</p>
              <p className="break-all rounded-xl border border-control-borde bg-superficie p-3 text-sm text-texto">{enlace}</p>
              <a href={`https://wa.me/?text=${encodeURIComponent(`Tu turno en ${ficha.nombre}: ${turno.hora}. Seguilo acá: ${enlace}`)}`} target="_blank" rel="noopener noreferrer" className={BOTON_SECUNDARIO}>
                Enviar por WhatsApp<span className="sr-only"> (se abre en otra pestaña)</span>
              </a>
            </>
          ) : (
            <button type="button" onClick={compartir} disabled={compartiendo || ocupado} className={BOTON_SECUNDARIO}>
              {compartiendo ? 'Creando enlace…' : 'Compartir enlace del turno'}
            </button>
          )}
        </div>
      ) : null}

      {turno.estado === 'pendiente' ? (
        <div className="flex flex-col gap-3 rounded-2xl bg-superficie-hundida p-4">
          <label htmlFor="detalle-medio" className={ETIQUETA}>Cobrar la seña con</label>
          <select id="detalle-medio" value={medio} onChange={(e) => setMedio(e.target.value as MedioCobro)} className={CAMPO}>
            {MEDIOS.map((m) => <option key={m} value={m}>{MEDIO_ETIQUETA[m]}</option>)}
          </select>
          <button type="button" disabled={ocupado} onClick={() => ejecutar(() => registrarSena(turno, medio), 'Seña registrada. Turno confirmado', false)} className={BOTON_PRIMARIO}>
            Registrar seña de {importe(turno.senaCentavos, ficha.moneda)}
          </button>
          <button type="button" disabled={ocupado} onClick={() => pasarA('confirmado')} className={BOTON_SECUNDARIO}>
            Confirmar sin seña
          </button>
        </div>
      ) : null}

      {turno.estado === 'confirmado' ? (
        <div className="flex flex-col gap-3 sm:flex-row">
          <button type="button" disabled={ocupado} onClick={() => pasarA('completado')} className={`${BOTON_PRIMARIO} sm:flex-1`}>Marcar completado</button>
          <button type="button" disabled={ocupado} onClick={() => pasarA('ausente')} className={`${BOTON_SECUNDARIO} sm:flex-1`}>No vino</button>
        </div>
      ) : null}

      {turno.recurringId && cancelable ? (
        <div className="flex flex-col gap-3 rounded-2xl bg-superficie-hundida p-4">
          {verAbono ? (
            abono.cargando ? (
              <p className="text-sm text-texto-2" aria-live="polite">Cargando abono…</p>
            ) : abono.error ? (
              <p role="alert" className="text-sm text-error">{abono.error}</p>
            ) : abono.datos ? (
              <dl className="flex flex-col gap-1 text-sm">
                <div className="flex justify-between gap-4"><dt className="text-texto-2">Día y hora</dt><dd className="text-texto tabular-nums">{DIAS[abono.datos.diaSemana]} {horaDeMinutos(abono.datos.inicioMin)}–{horaDeMinutos(abono.datos.finMin)}</dd></div>
                <div className="flex justify-between gap-4"><dt className="text-texto-2">Semanas reservadas</dt><dd className="text-texto tabular-nums">{abono.datos.semanasRestantes}</dd></div>
                <div className="flex justify-between gap-4"><dt className="text-texto-2">Último turno</dt><dd className="text-texto">{abono.datos.ultimoTurno ? fechaLarga(abono.datos.ultimoTurno) : 'Sin turnos futuros'}</dd></div>
                <div className="flex justify-between gap-4"><dt className="text-texto-2">Estado</dt><dd className="text-texto">{abono.datos.estado === 'pausada' ? 'Pausado' : 'Activo'}</dd></div>
              </dl>
            ) : (
              <p className="text-sm text-texto-2">Este abono ya no está disponible.</p>
            )
          ) : null}
          <div className="flex flex-col gap-3 sm:flex-row">
            <button type="button" aria-expanded={verAbono} onClick={() => setVerAbono((v) => !v)} className={`${BOTON_SECUNDARIO} sm:flex-1`}>
              {verAbono ? 'Ocultar abono' : 'Ver abono'}
            </button>
            <button type="button" disabled={ocupado} onClick={liberarFecha} className={`${BOTON_SECUNDARIO} sm:flex-1`}>
              {porLiberar ? 'Tocá de nuevo para liberar esta fecha' : 'Liberar esta fecha'}
            </button>
          </div>
          <p className="text-sm text-texto-2">Liberar esta fecha cancela solo este turno. Las demás semanas del abono siguen reservadas.</p>
        </div>
      ) : null}

      {!turno.recurringId && cancelable ? (
        <div className="flex flex-col gap-3 rounded-2xl bg-superficie-hundida p-4">
          {turno.telefono ? (
            <>
              <label htmlFor="detalle-semanas" className={ETIQUETA}>Convertir en turno fijo: semanas a reservar</label>
              <select id="detalle-semanas" value={semanas} onChange={(e) => setSemanas(Number(e.target.value) as SemanasAbono)} className={CAMPO}>
                {SEMANAS_ABONO.map((n) => <option key={n} value={n}>{n} semanas</option>)}
              </select>
              <button type="button" disabled={ocupado} onClick={convertir} className={BOTON_SECUNDARIO}>Convertir en turno fijo</button>
            </>
          ) : (
            <p className="text-sm text-texto-2">Para convertirlo en turno fijo, primero cargá un teléfono de contacto.</p>
          )}
        </div>
      ) : null}

      <div className="flex flex-col-reverse gap-3 pt-1 sm:flex-row sm:items-center sm:justify-between">
        {cancelable ? (
          <button
            type="button"
            disabled={ocupado}
            onClick={() => (porCancelar ? pasarA('cancelado') : setPorCancelar(true))}
            className="inline-flex min-h-12 items-center justify-center rounded-full px-4 text-base font-semibold text-error transition-colors duration-300 hover:bg-error-suave disabled:opacity-60"
          >
            {porCancelar ? 'Tocá de nuevo para cancelar' : 'Cancelar turno'}
          </button>
        ) : <span />}
        <button type="button" onClick={onCerrar} className={BOTON_SECUNDARIO}>Cerrar</button>
      </div>
      <p aria-live="polite" className="sr-only">{porCancelar ? 'Tocá de nuevo para confirmar la cancelación. No se puede deshacer.' : porLiberar ? 'Tocá de nuevo para liberar esta fecha del abono.' : ''}</p>
    </div>
  );
}
