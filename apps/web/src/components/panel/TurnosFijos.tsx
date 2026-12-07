'use client';

import { useState, type FormEvent } from 'react';
import { BOTON_PRIMARIO, BOTON_SECUNDARIO, CAMPO, DIAS, ETIQUETA, fechaLarga, horaDeMinutos } from './datos';
import { Hoja } from './Hoja';
import { usePanel } from './PanelProvider';
import { useConsulta } from './useConsulta';
import {
  actualizarTurnoFijo,
  darDeBajaTurnoFijo,
  extenderTurnoFijo,
  listarTurnosFijos,
  pausarTurnoFijo,
  reactivarTurnoFijo,
  SEMANAS_ABONO,
  type SemanasAbono,
} from '@/lib/api/panel';
import { ErrorPanel, type FichaLocal, type TurnoFijo } from '@/types/panel';
import { EsqueletoFilas } from '@/components/ui/Esqueleto';
import { EstadoError } from '@/components/ui/EstadoError';
import { EstadoVacio } from '@/components/ui/EstadoVacio';

/** Por debajo de este número de semanas reservadas, el aviso pide extender el abono. */
export const UMBRAL_SEMANAS = 4;

/** Lunes primero: la semana del local empieza el lunes. */
const ordenDia = (d: number) => (d + 6) % 7;

const etiquetaSemanas = (t: TurnoFijo) => {
  if (t.estado === 'pausada') return 'Pausado';
  if (t.semanasRestantes === 0) return 'Vencido';
  return `${t.semanasRestantes} ${t.semanasRestantes === 1 ? 'semana reservada' : 'semanas reservadas'}`;
};

/** Pestaña de abonos semanales: lista por día y hora, con aviso cuando se acaban las semanas. */
export function TurnosFijos({ ficha, onCambio }: { ficha: FichaLocal; onCambio: () => void }) {
  const [recarga, setRecarga] = useState(0);
  const [abierto, setAbierto] = useState<TurnoFijo | null>(null);
  const consulta = useConsulta(() => listarTurnosFijos(ficha), JSON.stringify([recarga]));
  const recargar = () => setRecarga((n) => n + 1);

  if (consulta.cargando) return <EsqueletoFilas filas={3} />;
  if (consulta.error) return <EstadoError mensaje={consulta.error} onReintentar={recargar} />;

  const turnos = [...(consulta.datos ?? [])].sort((a, b) => ordenDia(a.diaSemana) - ordenDia(b.diaSemana) || a.inicioMin - b.inicioMin);

  if (turnos.length === 0) {
    return (
      <EstadoVacio
        icono="agenda"
        titulo="No hay turnos fijos."
        texto="Para crear uno, cargá un turno en Nuevo turno y marcá Repetir todas las semanas."
      />
    );
  }

  const cambio = () => {
    recargar();
    onCambio();
  };

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-texto-2">{turnos.length} {turnos.length === 1 ? 'turno fijo' : 'turnos fijos'}</p>
      <ul className="divide-y divide-linea overflow-hidden rounded-2xl border border-linea bg-superficie">
        {turnos.map((t) => {
          const porVencer = t.estado === 'activa' && t.semanasRestantes < UMBRAL_SEMANAS;
          return (
            <li key={t.id}>
              <button type="button" onClick={() => setAbierto(t)} className="flex min-h-14 w-full flex-col gap-1 px-4 py-3.5 text-left transition-colors duration-300 hover:bg-superficie-hundida">
                <span className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                  <span className="text-base font-semibold text-texto">{DIAS[t.diaSemana]} <span className="tabular-nums">{horaDeMinutos(t.inicioMin)}–{horaDeMinutos(t.finMin)}</span></span>
                  <span className="text-sm text-texto-2">{t.cancha}</span>
                </span>
                <span className="text-base text-texto">{t.cliente}</span>
                <span className="flex flex-wrap gap-x-3 text-sm text-texto-2">
                  <span>{etiquetaSemanas(t)}</span>
                  {porVencer ? <span className="font-medium text-alerta">Quedan menos de {UMBRAL_SEMANAS} semanas</span> : null}
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      <Hoja abierta={abierto !== null} onCerrar={() => setAbierto(null)} titulo="Turno fijo">
        {abierto ? (
          <AccionesTurnoFijo key={abierto.id} turno={abierto} onCambio={cambio} onCerrar={() => setAbierto(null)} />
        ) : null}
      </Hoja>
    </div>
  );
}

function AccionesTurnoFijo({ turno, onCambio, onCerrar }: { turno: TurnoFijo; onCambio: () => void; onCerrar: () => void }) {
  const { avisar } = usePanel();
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [semanas, setSemanas] = useState<SemanasAbono>(8);
  const [editando, setEditando] = useState(false);
  const [cliente, setCliente] = useState(turno.cliente);
  const [telefono, setTelefono] = useState(turno.telefono);
  const [notas, setNotas] = useState(turno.notas ?? '');
  const [porBaja, setPorBaja] = useState(false);
  const porVencer = turno.estado === 'activa' && turno.semanasRestantes < UMBRAL_SEMANAS;

  const ejecutar = async (accion: () => Promise<string>, cerrar: boolean) => {
    if (ocupado) return;
    setOcupado(true);
    setError(null);
    try {
      const texto = await accion();
      avisar(texto);
      onCambio();
      if (cerrar) onCerrar();
    } catch (err) {
      setError(err instanceof ErrorPanel ? err.message : 'No pudimos guardar el cambio. Probá de nuevo.');
    } finally {
      setOcupado(false);
      setPorBaja(false);
    }
  };

  const extender = () =>
    ejecutar(async () => {
      const n = await extenderTurnoFijo(turno.id, semanas);
      return n > 0 ? `Abono extendido: ${n} ${n === 1 ? 'turno nuevo' : 'turnos nuevos'}` : 'El abono ya cubre esas semanas';
    }, true);

  const pausar = () => ejecutar(async () => {
    await pausarTurnoFijo(turno.id);
    return 'Abono pausado. No se reservan semanas nuevas';
  }, true);

  const reactivar = () => ejecutar(async () => {
    const n = await reactivarTurnoFijo(turno.id, semanas);
    return `Abono reactivado: ${n} ${n === 1 ? 'turno nuevo' : 'turnos nuevos'}`;
  }, true);

  const guardarDatos = async (e: FormEvent) => {
    e.preventDefault();
    await ejecutar(async () => {
      await actualizarTurnoFijo(turno.id, { cliente, telefono, notas });
      setEditando(false);
      return 'Datos del abono guardados';
    }, false);
  };

  const darDeBaja = () => {
    if (!porBaja) return setPorBaja(true);
    return ejecutar(async () => {
      await darDeBajaTurnoFijo(turno.id);
      return 'Abono dado de baja. Las semanas futuras se cancelaron';
    }, true);
  };

  return (
    <div aria-busy={ocupado} className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <p className="text-lg font-semibold tracking-tight text-texto">{turno.cliente}</p>
        <p className="text-base text-texto-2 tabular-nums">
          {DIAS[turno.diaSemana]} {horaDeMinutos(turno.inicioMin)}–{horaDeMinutos(turno.finMin)} · {turno.cancha}
        </p>
      </div>

      <dl className="divide-y divide-linea rounded-2xl border border-linea">
        {[
          ['Estado', turno.estado === 'pausada' ? 'Pausado' : 'Activo'],
          ['Semanas reservadas', String(turno.semanasRestantes)],
          ['Último turno', turno.ultimoTurno ? fechaLarga(turno.ultimoTurno) : 'Sin turnos futuros'],
          ['Desde', fechaLarga(turno.fechaInicio)],
          ['Teléfono', turno.telefono || 'Sin teléfono'],
        ].map(([clave, valor]) => (
          <div key={clave} className="flex min-h-11 items-center justify-between gap-4 px-4 py-2.5">
            <dt className="text-sm text-texto-2">{clave}</dt>
            <dd className="text-right text-base text-texto tabular-nums">{valor}</dd>
          </div>
        ))}
      </dl>
      {turno.notas ? <p className="text-sm text-texto-2">Notas: {turno.notas}</p> : null}

      {porVencer ? (
        <p role="status" className="rounded-xl bg-alerta-suave px-4 py-3 text-base text-alerta">
          {turno.semanasRestantes === 0
            ? 'El abono venció. Extendelo para seguir reservando este horario.'
            : `Quedan ${turno.semanasRestantes} ${turno.semanasRestantes === 1 ? 'semana' : 'semanas'}. Extendelo antes de que se acabe.`}
        </p>
      ) : null}

      {error ? <p role="alert" className="text-sm text-error">{error}</p> : null}

      {editando ? (
        <form onSubmit={guardarDatos} noValidate className="flex flex-col gap-4 rounded-2xl bg-superficie-hundida p-4">
          <div className="flex flex-col gap-2">
            <label htmlFor="fijo-cliente" className={ETIQUETA}>Cliente</label>
            <input id="fijo-cliente" value={cliente} onChange={(e) => setCliente(e.target.value)} autoComplete="off" className={CAMPO} />
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="fijo-telefono" className={ETIQUETA}>Teléfono</label>
            <input id="fijo-telefono" value={telefono} onChange={(e) => setTelefono(e.target.value)} type="tel" inputMode="tel" autoComplete="off" className={CAMPO} />
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="fijo-notas" className={ETIQUETA}>Notas</label>
            <textarea id="fijo-notas" value={notas} onChange={(e) => setNotas(e.target.value)} rows={3} maxLength={500} className="w-full rounded-xl border border-control-borde bg-superficie px-3 py-2 text-base text-texto" />
          </div>
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <button type="button" onClick={() => setEditando(false)} className={BOTON_SECUNDARIO}>Cancelar</button>
            <button type="submit" disabled={ocupado} className={BOTON_PRIMARIO}>{ocupado ? 'Guardando…' : 'Guardar datos'}</button>
          </div>
        </form>
      ) : (
        <button type="button" onClick={() => setEditando(true)} className={BOTON_SECUNDARIO}>Editar notas y contacto</button>
      )}

      {turno.estado === 'activa' ? (
        <div className="flex flex-col gap-3 rounded-2xl bg-superficie-hundida p-4">
          <label htmlFor="fijo-semanas" className={ETIQUETA}>Semanas a sumar</label>
          <select id="fijo-semanas" value={semanas} onChange={(e) => setSemanas(Number(e.target.value) as SemanasAbono)} className={CAMPO}>
            {SEMANAS_ABONO.map((n) => <option key={n} value={n}>{n} semanas</option>)}
          </select>
          <button type="button" disabled={ocupado} onClick={extender} className={BOTON_PRIMARIO}>Extender abono</button>
          <button type="button" disabled={ocupado} onClick={pausar} className={BOTON_SECUNDARIO}>Pausar abono</button>
        </div>
      ) : (
        <div className="flex flex-col gap-3 rounded-2xl bg-superficie-hundida p-4">
          <label htmlFor="fijo-semanas" className={ETIQUETA}>Semanas a reservar al reactivar</label>
          <select id="fijo-semanas" value={semanas} onChange={(e) => setSemanas(Number(e.target.value) as SemanasAbono)} className={CAMPO}>
            {SEMANAS_ABONO.map((n) => <option key={n} value={n}>{n} semanas</option>)}
          </select>
          <button type="button" disabled={ocupado} onClick={reactivar} className={BOTON_PRIMARIO}>Reactivar abono</button>
        </div>
      )}

      <div className="flex flex-col-reverse gap-3 pt-1 sm:flex-row sm:items-center sm:justify-between">
        <button
          type="button"
          disabled={ocupado}
          onClick={darDeBaja}
          className="inline-flex min-h-12 items-center justify-center rounded-full px-4 text-base font-semibold text-error transition-colors duration-300 hover:bg-error-suave disabled:opacity-60"
        >
          {porBaja ? 'Tocá de nuevo para dar de baja' : 'Dar de baja el abono'}
        </button>
        <button type="button" onClick={onCerrar} className={BOTON_SECUNDARIO}>Cerrar</button>
      </div>
      <p aria-live="polite" className="sr-only">{porBaja ? 'Tocá de nuevo para confirmar la baja. Se cancelan las semanas futuras.' : ''}</p>
    </div>
  );
}
