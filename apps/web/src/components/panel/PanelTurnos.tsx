'use client';

import { useCallback, useEffect, useState } from 'react';
import { CabeceraVista } from './CabeceraVista';
import { DetalleTurno } from './DetalleTurno';
import { FormularioBloqueo } from './FormularioBloqueo';
import { FormularioTurno } from './FormularioTurno';
import { TurnosFijos } from './TurnosFijos';
import { Hoja } from './Hoja';
import { Segmentado } from './Controles';
import { BOTON_PRIMARIO, BOTON_SECUNDARIO, CAMPO, ESTADO_CLASE, ETIQUETA_ESTADO, etiquetaCasillero, fechaLarga, turnosActivos } from './datos';
import { useConsulta } from './useConsulta';
import { usePanel } from './PanelProvider';
import { levantarBloqueo, listarBloqueos, listarHorarios, listarTurnos, MOTIVOS_BLOQUEO, sumarDias } from '@/lib/api/panel';
import { ErrorPanel, type Bloqueo, type FichaLocal, type FiltroEstado, type HorarioLibre, type Turno } from '@/types/panel';
import { Icono } from '@/components/Icon';
import { EsqueletoFilas } from '@/components/ui/Esqueleto';
import { EstadoError } from '@/components/ui/EstadoError';
import { EstadoVacio } from '@/components/ui/EstadoVacio';

type Vista = 'lista' | 'grilla';
type Abierto = { turno: Turno } | { nuevo: true; inicial?: { canchaId: string; iniciaEn: string } } | { bloquear: true } | null;

const ETIQUETA_MOTIVO = Object.fromEntries(MOTIVOS_BLOQUEO.map((m) => [m.valor, m.texto])) as Record<string, string>;

const FILTROS: { valor: FiltroEstado; texto: string }[] = [
  { valor: 'todos', texto: 'Todos' },
  { valor: 'activos', texto: 'Activos' },
  { valor: 'pendientes', texto: 'Esperan seña' },
];

type Seccion = 'agenda' | 'fijos';
const SECCIONES: { valor: Seccion; texto: string }[] = [
  { valor: 'agenda', texto: 'Agenda' },
  { valor: 'fijos', texto: 'Turnos fijos' },
];

const VISTAS: { valor: Vista; texto: string }[] = [
  { valor: 'lista', texto: 'Lista' },
  { valor: 'grilla', texto: 'Grilla' },
];

const BOTON_DIA = 'inline-flex min-h-11 items-center rounded-full border border-control-borde px-4 text-sm font-semibold text-texto transition-colors duration-300 hover:bg-marca-suave';

export function PanelTurnos() {
  const { carga, reintentar, ficha, hoy } = usePanel();

  if (carga === 'error') {
    return (
      <div className="flex flex-col gap-6">
        <CabeceraVista titulo="Turnos" />
        <EstadoError mensaje="No pudimos traer los datos del local." onReintentar={reintentar} />
      </div>
    );
  }
  if (carga !== 'listo' || !ficha) {
    return (
      <div className="flex flex-col gap-6">
        <CabeceraVista titulo="Turnos" />
        <EsqueletoFilas filas={5} />
      </div>
    );
  }
  return <TurnosDelLocal key={ficha.id} ficha={ficha} hoy={hoy} />;
}

function TurnosDelLocal({ ficha, hoy }: { ficha: FichaLocal; hoy: string }) {
  const { versionTurnos, avisar } = usePanel();
  const [fecha, setFecha] = useState(hoy);
  const [texto, setTexto] = useState('');
  const [filtro, setFiltro] = useState<FiltroEstado>('todos');
  const [vista, setVista] = useState<Vista>('grilla');
  const [abierto, setAbierto] = useState<Abierto>(null);
  const [recarga, setRecarga] = useState(0);
  const [seccion, setSeccion] = useState<Seccion>('agenda');
  const agenda = seccion === 'agenda';
  const cerrar = useCallback(() => setAbierto(null), []);
  // Levantar un bloqueo pide doble toque: el primero marca, el segundo confirma. Se desarma solo a los 4 segundos.
  const [confirmarId, setConfirmarId] = useState<string | null>(null);
  const [levantando, setLevantando] = useState<string | null>(null);
  useEffect(() => {
    if (!confirmarId) return;
    const t = setTimeout(() => setConfirmarId(null), 4000);
    return () => clearTimeout(t);
  }, [confirmarId]);

  // Cada cambio de fecha o escritura de turnos vuelve a consultar al servidor.
  const consulta = useConsulta(() => listarTurnos(ficha, fecha), JSON.stringify([fecha, versionTurnos, recarga]));
  // La grilla necesita los horarios de cada cancha: solo se piden cuando se la mira.
  const bloqueos = useConsulta(() => listarBloqueos(ficha, fecha), JSON.stringify([fecha, versionTurnos, recarga]));
  const grilla = useConsulta(
    () => (vista === 'grilla' ? Promise.all(ficha.canchas.map((c) => listarHorarios(ficha, c.id, fecha))) : Promise.resolve(null)),
    JSON.stringify([vista, fecha, versionTurnos, recarga]),
  );

  const todos = consulta.datos ?? [];
  const q = texto.trim().toLowerCase();
  const visibles = todos
    .filter((t) => (filtro === 'activos' ? turnosActivos([t]).length > 0 : filtro === 'pendientes' ? t.estado === 'pendiente' : true))
    .filter((t) => !q || t.cliente.toLowerCase().includes(q) || t.cancha.toLowerCase().includes(q) || t.codigo.toLowerCase().includes(q));
  const hayFiltros = q !== '' || filtro !== 'todos';
  const limpiar = () => {
    setTexto('');
    setFiltro('todos');
  };
  const recargar = () => setRecarga((n) => n + 1);
  const tocarLevantar = async (b: Bloqueo) => {
    if (levantando) return;
    if (confirmarId !== b.id) {
      setConfirmarId(b.id);
      return;
    }
    setConfirmarId(null);
    setLevantando(b.id);
    try {
      await levantarBloqueo(b.id);
      avisar('Bloqueo levantado. La cancha vuelve a estar disponible.');
      recargar();
    } catch (err) {
      avisar(err instanceof ErrorPanel ? err.message : 'No pudimos levantar el bloqueo. Probá de nuevo.', 'error');
    } finally {
      setLevantando(null);
    }
  };
  const botonLevantar = { confirmarId, levantando, onTocar: tocarLevantar };

  return (
    <div className="flex flex-col gap-6">
      <CabeceraVista
        titulo="Turnos"
        contexto={fechaLarga(fecha)}
        acciones={
          <>
            <Segmentado etiqueta="Vista" opciones={VISTAS} valor={vista} onCambio={setVista} />
            <button type="button" onClick={() => setAbierto({ bloquear: true })} className={BOTON_SECUNDARIO}>
              Bloquear cancha
            </button>
            <button type="button" onClick={() => setAbierto({ nuevo: true })} className={BOTON_PRIMARIO}>
              <Icono nombre="mas" className="size-5" />
              Nuevo turno
            </button>
          </>
        }
      />

      <Segmentado etiqueta="Sección" opciones={SECCIONES} valor={seccion} onCambio={setSeccion} />

      {agenda ? (
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" onClick={() => setFecha(sumarDias(fecha, -1))} className={BOTON_DIA}>Día anterior</button>
        <label htmlFor="turnos-fecha" className="sr-only">Fecha</label>
        <input id="turnos-fecha" type="date" value={fecha} onChange={(e) => e.target.value && setFecha(e.target.value)} className={`${CAMPO} w-auto`} />
        <button type="button" onClick={() => setFecha(sumarDias(fecha, 1))} className={BOTON_DIA}>Día siguiente</button>
        {fecha !== hoy ? <button type="button" onClick={() => setFecha(hoy)} className={BOTON_DIA}>Volver a hoy</button> : null}
      </div>
      ) : null}

      {agenda && vista === 'lista' ? (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-xs">
            <Icono nombre="buscar" className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-texto-2" />
            <input
              type="search"
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              placeholder="Buscar cliente, cancha o código"
              aria-label="Buscar por cliente, cancha o código"
              className={`${CAMPO} pl-10 placeholder:text-texto-2`}
            />
          </div>
          <Segmentado etiqueta="Filtrar por estado" opciones={FILTROS} valor={filtro} onCambio={setFiltro} />
        </div>
      ) : null}

      {!agenda ? (
        <TurnosFijos ficha={ficha} onCambio={recargar} />
      ) : consulta.cargando || bloqueos.cargando || (vista === 'grilla' && grilla.cargando) ? (
        <EsqueletoFilas filas={5} />
      ) : consulta.error || bloqueos.error || grilla.error ? (
        <EstadoError mensaje={consulta.error ?? bloqueos.error ?? grilla.error ?? ''} onReintentar={recargar} />
      ) : vista === 'grilla' ? (
        <>
          <BloqueosDelDia bloqueos={bloqueos.datos ?? []} {...botonLevantar} />
          <Grilla ficha={ficha} turnos={todos} bloqueos={bloqueos.datos ?? []} horarios={grilla.datos ?? []} onTurno={(t) => setAbierto({ turno: t })} onLibre={(inicial) => setAbierto({ nuevo: true, inicial })} {...botonLevantar} />
        </>
      ) : (
        <>
          <BloqueosDelDia bloqueos={bloqueos.datos ?? []} {...botonLevantar} />
          <p aria-live="polite" className="text-sm text-texto-2">
            {visibles.length} {visibles.length === 1 ? 'turno' : 'turnos'}
          </p>
          {visibles.length === 0 ? (
            hayFiltros ? (
              <EstadoVacio icono="buscar" titulo="No hay turnos que coincidan." texto="Probá con otro nombre o quitá los filtros." accion={{ texto: 'Limpiar búsqueda y filtros', onClick: limpiar }} />
            ) : (
              <EstadoVacio icono="agenda" titulo="No hay turnos este día." texto="Cargá uno o esperá a que alguien reserve." accion={{ texto: 'Cargar un turno', onClick: () => setAbierto({ nuevo: true }) }} />
            )
          ) : (
            <ul className="divide-y divide-linea overflow-hidden rounded-2xl border border-linea bg-superficie">
              {visibles.map((t) => (
                <li key={t.id}>
                  <button type="button" onClick={() => setAbierto({ turno: t })} className="flex min-h-14 w-full items-center gap-4 px-4 py-3.5 text-left transition-colors duration-300 hover:bg-superficie-hundida">
                    <span className="w-12 shrink-0 text-base font-semibold tabular-nums text-texto">{t.hora}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-base text-texto">{t.cliente}</span>
                      <span className="block text-sm text-texto-2">
                        {t.cancha}
                        {t.recurringId ? <span className="font-medium text-texto"> · Turno fijo</span> : null}
                      </span>
                    </span>
                    <span className={`shrink-0 rounded-full px-3 py-1 text-sm font-medium ${ESTADO_CLASE[t.estado]}`}>{ETIQUETA_ESTADO[t.estado]}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      <Hoja abierta={abierto !== null} onCerrar={cerrar} titulo={abierto && 'turno' in abierto ? 'Turno' : abierto && 'bloquear' in abierto ? 'Bloquear cancha' : 'Nuevo turno'}>
        {abierto && 'turno' in abierto ? (
          <DetalleTurno key={abierto.turno.id} ficha={ficha} turno={abierto.turno} onCerrar={cerrar} onCambio={recargar} />
        ) : abierto && 'bloquear' in abierto ? (
          <FormularioBloqueo key={fecha} ficha={ficha} fecha={fecha} onGuardado={() => { cerrar(); recargar(); }} onCancelar={cerrar} />
        ) : abierto ? (
          <FormularioTurno key={`${fecha}-${abierto.inicial?.canchaId}-${abierto.inicial?.iniciaEn}`} ficha={ficha} fecha={fecha} inicial={abierto.inicial} onGuardado={cerrar} onCancelar={cerrar} />
        ) : null}
      </Hoja>
    </div>
  );
}

/** Bloqueos del día, por encima de la agenda. Un bloqueo no cancela turnos: se listan aparte. */
type LevantarProps = { confirmarId: string | null; levantando: string | null; onTocar: (b: Bloqueo) => void };

const vigente = (b: Bloqueo) => new Date(b.terminaEn).getTime() > Date.now();

function BloqueosDelDia({ bloqueos, ...levantar }: { bloqueos: Bloqueo[] } & LevantarProps) {
  if (bloqueos.length === 0) return null;
  return (
    <section aria-labelledby="bloqueos-dia" className="flex flex-col gap-3">
      <h2 id="bloqueos-dia" className="text-base font-semibold text-texto">Bloqueos del día</h2>
      <ul className="divide-y divide-linea overflow-hidden rounded-2xl border border-linea bg-superficie">
        {bloqueos.map((b) => (
          <li key={b.id} className="flex items-start gap-4 px-4 py-3.5">
            <span className="w-28 shrink-0 text-base font-semibold tabular-nums text-texto">{b.hora} a {b.horaFin}</span>
            <span className="min-w-0 flex-1">
              <span className="block text-base text-texto">{b.cancha} · {ETIQUETA_MOTIVO[b.motivo] ?? b.motivo}</span>
              {b.detalle ? <span className="block text-sm text-texto-2">{b.detalle}</span> : null}
            </span>
            {vigente(b) ? (
              <button
                type="button"
                onClick={() => levantar.onTocar(b)}
                disabled={levantar.levantando !== null}
                aria-label={`${levantar.confirmarId === b.id ? 'Confirmar: levantar' : 'Levantar'} bloqueo de ${b.cancha}, ${b.hora} a ${b.horaFin}`}
                className="inline-flex min-h-12 shrink-0 items-center rounded-sm border border-marca px-4 text-sm font-semibold text-marca transition-colors duration-300 hover:bg-marca-suave disabled:opacity-60"
              >
                {levantar.levantando === b.id ? 'Levantando…' : levantar.confirmarId === b.id ? 'Tocá otra vez' : 'Levantar bloqueo'}
              </button>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  );
}

type GrillaProps = {
  ficha: FichaLocal;
  turnos: Turno[];
  bloqueos: Bloqueo[];
  confirmarId: string | null;
  levantando: string | null;
  onTocar: (b: Bloqueo) => void;
  horarios: HorarioLibre[][];
  onTurno: (t: Turno) => void;
  onLibre: (inicial: { canchaId: string; iniciaEn: string }) => void;
};

/** Hora por cancha. Las filas salen de los horarios que publica el servidor para ese día. */
function Grilla({ ficha, turnos, bloqueos, horarios, onTurno, onLibre, confirmarId, levantando, onTocar }: GrillaProps) {
  const activos = turnosActivos(turnos);
  const filas = [...new Map(horarios.flat().map((h) => [h.iniciaEn, h.hora])).entries()].sort(([a], [b]) => a.localeCompare(b));

  if (ficha.canchas.length === 0) return <EstadoVacio icono="agenda" titulo="Este local no tiene canchas activas." texto="Cargalas desde la ficha del local." />;
  if (filas.length === 0) return <EstadoVacio icono="agenda" titulo="El local no abre este día." texto="No hay horarios publicados para esta fecha." />;

  return (
    <div className="flex flex-col gap-3">
      <ul aria-label="Referencias de la grilla" className="flex flex-wrap gap-2 text-sm">
        {[
          ['Libre', 'border border-dashed border-control-borde text-texto-2'],
          ['Pendiente', 'bg-alerta-suave text-alerta'],
          ['Señado', 'bg-marca-suave text-marca'],
          ['Pagado', 'bg-ok-suave text-ok'],
        ].map(([texto, clase]) => (
          <li key={texto} className={`rounded-full px-3 py-1 font-medium ${clase}`}>{texto}</li>
        ))}
      </ul>
    <div className="overflow-x-auto rounded-2xl border border-linea bg-superficie">
      <table className="w-full min-w-[32rem] border-collapse text-left">
        <caption className="sr-only">Turnos por hora y cancha</caption>
        <thead>
          <tr className="border-b border-linea">
            <th scope="col" className="w-20 px-4 py-3 text-sm font-medium text-texto-2">Hora</th>
            {ficha.canchas.map((c) => (
              <th key={c.id} scope="col" className="px-4 py-3 text-sm font-medium text-texto-2">{c.nombre}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {filas.map(([iniciaEn, hora]) => (
            <tr key={iniciaEn} className="border-b border-linea last:border-b-0">
              <th scope="row" className="px-4 py-3 text-base font-semibold tabular-nums text-texto">{hora}</th>
              {ficha.canchas.map((c, i) => {
                const t = activos.find((x) => x.canchaId === c.id && x.iniciaEn <= iniciaEn && x.terminaEn > iniciaEn);
                const horario = horarios[i]?.find((h) => h.iniciaEn === iniciaEn);
                const bloqueo = bloqueos.find((b) => (b.canchaId === null || b.canchaId === c.id) && b.iniciaEn <= iniciaEn && b.terminaEn > iniciaEn);
                return (
                  <td key={c.id} className="p-2">
                    {t ? (
                      <button
                        type="button"
                        onClick={() => onTurno(t)}
                        aria-label={`${hora}, ${c.nombre}: ${t.cliente}, ${etiquetaCasillero(t).texto}${t.recurringId ? ', turno fijo' : ''}. Ver turno`}
                        className={`flex min-h-14 w-full flex-col items-start justify-center rounded-xl px-3 py-2 text-left transition-[transform,filter] duration-300 hover:brightness-95 active:scale-[0.98] ${etiquetaCasillero(t).clase}`}
                      >
                        <span className="max-w-full truncate text-sm font-semibold">{t.cliente}</span>
                        <span className="text-xs">{etiquetaCasillero(t).texto}{t.recurringId ? ' · Turno fijo' : ''}</span>
                      </button>
                    ) : bloqueo && vigente(bloqueo) ? (
                      <button
                        type="button"
                        onClick={() => onTocar(bloqueo)}
                        disabled={levantando !== null}
                        aria-label={`${hora}, ${c.nombre}: bloqueado por ${ETIQUETA_MOTIVO[bloqueo.motivo] ?? bloqueo.motivo}. ${confirmarId === bloqueo.id ? 'Tocá otra vez para levantar el bloqueo' : 'Levantar bloqueo'}`}
                        className="flex min-h-14 w-full flex-col items-start justify-center rounded-xl bg-superficie-hundida px-3 py-2 text-left transition-colors duration-300 hover:bg-superficie-hundida/70 disabled:opacity-60"
                      >
                        <span className="text-sm font-semibold text-texto">{levantando === bloqueo.id ? 'Levantando…' : confirmarId === bloqueo.id ? 'Tocá otra vez' : 'Bloqueado'}</span>
                        <span className="max-w-full truncate text-xs text-texto-2">{ETIQUETA_MOTIVO[bloqueo.motivo] ?? bloqueo.motivo}</span>
                      </button>
                    ) : bloqueo ? (
                      <span className="flex min-h-14 w-full flex-col items-start justify-center rounded-xl bg-superficie-hundida px-3 py-2 text-left">
                        <span className="text-sm font-semibold text-texto-2">Bloqueo vencido</span>
                      </span>
                    ) : horario?.disponible ? (
                      <button
                        type="button"
                        onClick={() => onLibre({ canchaId: c.id, iniciaEn })}
                        aria-label={`${hora}, ${c.nombre}: libre. Cargar turno`}
                        className="flex min-h-14 w-full items-center justify-center rounded-xl border border-dashed border-control-borde px-3 text-sm text-texto-2 transition-colors duration-300 hover:border-marca hover:text-texto"
                      >
                        Libre
                      </button>
                    ) : (
                      <span className="flex min-h-14 w-full items-center justify-center rounded-xl bg-superficie-hundida px-3 text-sm text-texto-2">
                        No disponible
                      </span>
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
    </div>
  );
}
