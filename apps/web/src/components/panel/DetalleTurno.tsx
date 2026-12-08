'use client';

import { useState, type FormEvent } from 'react';
import { BOTON_PRIMARIO, BOTON_SECUNDARIO, CAMPO, DIAS, ESTADO_CLASE, ETIQUETA, ETIQUETA_ESTADO, MEDIOS, MEDIO_ETIQUETA, fechaLarga, horaDeMinutos } from './datos';
import { usePanel } from './PanelProvider';
import { CambiarHorarioTurno } from './CambiarHorarioTurno';
import { useConsulta } from './useConsulta';
import {
  agregarExtraTurno,
  convertirEnTurnoFijo,
  crearEnlaceTurno,
  editarReservaTurno,
  listarExtras,
  listarExtrasDeTurno,
  listarTurnosFijos,
  liberarFechaTurnoFijo,
  SEMANAS_ABONO,
  type EstadoDestino,
  type SemanasAbono,
} from '@/lib/api/panel';
import { importe } from '@/lib/publico';
import { enlaceAvisoTurno } from '@tuki/core/src/domain/aviso-whatsapp';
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
  const sumarExtra = (monto: number) => {
    setTurno((t) => ({ ...t, totalCentavos: t.totalCentavos + monto }));
    onCambio();
  };
  const [turno, setTurno] = useState(inicial);
  const [medio, setMedio] = useState<MedioCobro>('efectivo');
  const [ocupado, setOcupado] = useState(false);
  const [porCancelar, setPorCancelar] = useState(false);
  const [porLiberar, setPorLiberar] = useState(false);
  const [verAbono, setVerAbono] = useState(false);
  const [cambiandoHorario, setCambiandoHorario] = useState(false);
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
  // Aviso manual: sólo turnos vivos y con un teléfono utilizable. No envía nada: abre WhatsApp con el texto armado.
  const enlaceAviso =
    turno.estado === 'pendiente' || turno.estado === 'confirmado'
      ? enlaceAvisoTurno(turno.telefono, {
          local: ficha.nombre,
          cancha: turno.cancha,
          iniciaEn: turno.iniciaEn,
          zonaHoraria: ficha.zonaHoraria,
          estado: turno.estado,
          codigo: turno.codigo,
          cliente: turno.cliente,
          sena: turno.estado === 'pendiente' && turno.senaCentavos > 0 && !turno.senaCobrada ? importe(turno.senaCentavos, ficha.moneda) : null,
        })
      : null;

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
        <EditarTurno
          key={`${turno.totalCentavos}-${turno.senaCentavos}-${turno.notas ?? ''}`}
          ficha={ficha}
          turno={turno}
          onGuardado={(r) => {
            setTurno((t) => ({ ...t, totalCentavos: r.totalCentavos, senaCentavos: r.senaCentavos, notas: r.notas }));
            onCambio();
          }}
        />
      ) : null}

      {turno.estado === 'pendiente' || turno.estado === 'confirmado' ? (
        <SeccionExtras ficha={ficha} turnoId={turno.id} onAgregado={sumarExtra} />
      ) : null}

      {turno.estado === 'pendiente' || turno.estado === 'confirmado' ? (
        <div className="flex flex-col gap-3">
          {enlaceAviso ? (
            <>
              <a href={enlaceAviso} target="_blank" rel="noopener noreferrer" className={BOTON_SECUNDARIO}>
                Avisar por WhatsApp<span className="sr-only"> a {turno.cliente} (se abre en otra pestaña)</span>
              </a>
              <p className="-mt-1 text-sm text-texto-2">Se abre WhatsApp con el mensaje armado; revisalo y enviálo vos. Tuki no manda nada solo.</p>
            </>
          ) : (
            <p className="text-sm text-texto-2">Para avisar por WhatsApp hace falta un teléfono con código de país en el turno.</p>
          )}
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

      {turno.estado === 'pendiente' || turno.estado === 'confirmado' ? (
        <div className="flex flex-col gap-3">
          <button type="button" aria-expanded={cambiandoHorario} disabled={ocupado} onClick={() => setCambiandoHorario((v) => !v)} className={`${BOTON_SECUNDARIO} w-fit`}>
            {cambiandoHorario ? 'Cerrar cambio de horario' : 'Cambiar horario'}
          </button>
          {cambiandoHorario ? (
            <CambiarHorarioTurno
              ficha={ficha}
              turno={turno}
              onCerrar={() => setCambiandoHorario(false)}
              onHecho={() => {
                onCambio();
                onCerrar();
              }}
            />
          ) : null}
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

/** Extras del catálogo sumados a este turno. El servidor congela precio y suma el total; acá solo se muestra. */
function SeccionExtras({ ficha, turnoId, onAgregado }: { ficha: FichaLocal; turnoId: string; onAgregado: (monto: number) => void }) {
  const { avisar, refrescarTurnos, versionTurnos } = usePanel();
  const catalogo = useConsulta(() => listarExtras(ficha), JSON.stringify([ficha.id, versionTurnos]));
  const cargados = useConsulta(() => listarExtrasDeTurno(turnoId), JSON.stringify([turnoId, versionTurnos]));
  const activos = (catalogo.datos ?? []).filter((e) => e.activo);
  const [extraId, setExtraId] = useState('');
  const [cantidad, setCantidad] = useState(1);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const elegido = activos.find((e) => e.id === extraId) ?? activos[0];

  const agregar = async () => {
    if (!elegido || enviando) return;
    setEnviando(true);
    setError(null);
    try {
      const monto = await agregarExtraTurno(turnoId, elegido.id, cantidad);
      avisar(`${elegido.nombre} agregado. El total del turno se actualizó`);
      onAgregado(monto);
      refrescarTurnos();
      setCantidad(1);
    } catch (err) {
      setError(err instanceof ErrorPanel ? err.message : 'No pudimos agregar el extra. Probá de nuevo.');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <section aria-labelledby="extras-turno" className="flex flex-col gap-3 rounded-2xl bg-superficie-hundida p-4">
      <h3 id="extras-turno" className="text-base font-semibold text-texto">Extras del turno</h3>
      {catalogo.cargando || cargados.cargando ? (
        <p className="text-sm text-texto-2" aria-live="polite">Cargando extras…</p>
      ) : catalogo.error || cargados.error ? (
        <p role="alert" className="text-sm text-error">{catalogo.error ?? cargados.error}</p>
      ) : activos.length === 0 ? (
        <p className="text-sm text-texto-2">Este local no tiene extras activos. Cargalos en Mi local, sección Extras.</p>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_7rem_auto] sm:items-end">
          <div className="flex flex-col gap-2">
            <label htmlFor="detalle-extra" className={ETIQUETA}>Extra</label>
            <select id="detalle-extra" value={elegido?.id ?? ''} onChange={(e) => setExtraId(e.target.value)} className={CAMPO}>
              {activos.map((e) => <option key={e.id} value={e.id}>{e.nombre} · {importe(e.precioCentavos, ficha.moneda)}</option>)}
            </select>
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="detalle-cantidad" className={ETIQUETA}>Cantidad</label>
            <select id="detalle-cantidad" value={cantidad} onChange={(e) => setCantidad(Number(e.target.value))} className={CAMPO}>
              {Array.from({ length: 20 }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </div>
          <button type="button" disabled={enviando} onClick={agregar} className={BOTON_SECUNDARIO}>
            {enviando ? 'Agregando…' : 'Agregar al turno'}
          </button>
        </div>
      )}
      {error ? <p role="alert" className="text-sm text-error">{error}</p> : null}
      {cargados.datos && cargados.datos.length > 0 ? (
        <ul className="divide-y divide-linea rounded-xl border border-linea bg-superficie">
          {cargados.datos.map((x) => (
            <li key={x.id} className="flex min-h-11 items-center justify-between gap-4 px-4 py-2.5">
              <span className="text-base text-texto">{x.nombre} × {x.cantidad}</span>
              <span className="text-base text-texto tabular-nums">{importe(x.precioCentavos * x.cantidad, ficha.moneda)}</span>
            </li>
          ))}
        </ul>
      ) : cargados.datos ? (
        <p className="text-sm text-texto-2">Todavía no hay extras en este turno.</p>
      ) : null}
    </section>
  );
}

/** Importe en la moneda del local, con coma o punto decimal (hasta 2). Devuelve centavos o null si no es válido. */
function aCentavos(texto: string): number | null {
  const t = texto.trim().replace(',', '.');
  if (!/^\d+(\.\d{1,2})?$/.test(t)) return null;
  return Math.round(Number(t) * 100);
}

function aTextoPesos(centavos: number): string {
  const pesos = centavos / 100;
  return Number.isInteger(pesos) ? String(pesos) : pesos.toFixed(2).replace('.', ',');
}

/** Importe total y notas internas del turno. El servidor no deja bajar el total de lo ya cobrado. */
function EditarTurno({
  ficha,
  turno,
  onGuardado,
}: {
  ficha: FichaLocal;
  turno: Turno;
  onGuardado: (r: { totalCentavos: number; senaCentavos: number; notas: string | null }) => void;
}) {
  const { avisar } = usePanel();
  const [importeTexto, setImporteTexto] = useState(aTextoPesos(turno.totalCentavos));
  const [notas, setNotas] = useState(turno.notas ?? '');
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const guardar = async (e: FormEvent) => {
    e.preventDefault();
    if (enviando) return;
    setError(null);
    const centavos = aCentavos(importeTexto);
    if (centavos === null) return setError('Ingresá el importe en pesos, por ejemplo 12000 o 12000,50.');
    if (notas.trim().length > 500) return setError('Las notas son demasiado largas. Acortalas (máximo 500 caracteres).');
    setEnviando(true);
    try {
      const r = await editarReservaTurno(turno, { totalCentavos: centavos, notas: notas.trim() });
      onGuardado(r);
      avisar('Importe y notas guardados');
    } catch (err) {
      setError(err instanceof ErrorPanel ? err.message : 'No pudimos guardar el cambio. Probá de nuevo.');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <form onSubmit={guardar} aria-labelledby="editar-turno" className="flex flex-col gap-4 rounded-2xl bg-superficie-hundida p-4">
      <h3 id="editar-turno" className="text-base font-semibold text-texto">Editar importe y notas</h3>
      <div className="flex flex-col gap-2">
        <label htmlFor="editar-importe" className={ETIQUETA}>Importe total ({ficha.moneda})</label>
        <input
          id="editar-importe"
          inputMode="decimal"
          autoComplete="off"
          value={importeTexto}
          onChange={(e) => setImporteTexto(e.target.value)}
          aria-describedby="editar-importe-ayuda"
          className={`${CAMPO} tabular-nums`}
        />
        <p id="editar-importe-ayuda" className="text-sm text-texto-2">
          No puede quedar por debajo de lo ya cobrado. Si la seña no está cobrada, se recalcula con el porcentaje del local.
        </p>
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor="editar-notas" className={ETIQUETA}>Notas internas</label>
        <textarea
          id="editar-notas"
          rows={3}
          maxLength={500}
          value={notas}
          onChange={(e) => setNotas(e.target.value)}
          aria-describedby="editar-notas-ayuda"
          className="w-full rounded-xl border border-control-borde bg-superficie px-3 py-2 text-base text-texto"
        />
        <p id="editar-notas-ayuda" className="text-sm text-texto-2 tabular-nums">Solo las ve el equipo del local. {notas.length}/500</p>
      </div>
      {error ? <p role="alert" className="text-sm text-error">{error}</p> : null}
      <div>
        <button type="submit" disabled={enviando} className={BOTON_SECUNDARIO}>{enviando ? 'Guardando…' : 'Guardar importe y notas'}</button>
      </div>
    </form>
  );
}
