'use client';

import { useId, useState, type FormEvent } from 'react';
import { BOTON_SECUNDARIO, CAMPO, ETIQUETA } from './datos';
import { CabeceraVista } from './CabeceraVista';
import { usePanel } from './PanelProvider';
import { useConsulta } from './useConsulta';
import { guardarClienteLocal, listarClientes, type ClientePanel } from '@/lib/api/panel';
import { ErrorPanel, type FichaLocal } from '@/types/panel';
import { EsqueletoFilas } from '@/components/ui/Esqueleto';
import { EstadoError } from '@/components/ui/EstadoError';
import { EstadoVacio } from '@/components/ui/EstadoVacio';

const ES_CUENTA = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Clientes del local: reservas, faltazos y última visita. Lectura desde crm_clientes_local (sólo equipo del local). */
export function PanelClientes() {
  const { ficha, carga, reintentar, avisar } = usePanel();
  const [texto, setTexto] = useState('');
  const [version, setVersion] = useState(0);
  const [abierto, setAbierto] = useState<string | null>(null);
  const consulta = useConsulta(
    () => (ficha ? listarClientes(ficha) : Promise.resolve([] as ClientePanel[])),
    JSON.stringify([ficha?.id ?? null, version]),
  );

  if (carga === 'error') return <EstadoError mensaje="No pudimos cargar el panel." onReintentar={reintentar} />;
  if (!ficha) return <EsqueletoFilas />;

  const locale = ficha.zonaHoraria.startsWith('Europe/') ? 'es-ES' : 'es-AR';
  const fecha = (iso: string) => new Intl.DateTimeFormat(locale, { timeZone: ficha.zonaHoraria, day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(iso));
  const termino = texto.trim().toLowerCase();
  const todos = consulta.datos ?? [];
  const lista = todos.filter((c) => !termino || (c.nombre ?? '').toLowerCase().includes(termino) || c.clave.toLowerCase().includes(termino));

  return (
    <div className="flex flex-col gap-6">
      <CabeceraVista titulo="Clientes" contexto={`${ficha.nombre} · quienes reservaron en este local`} />

      <div className="flex flex-col gap-2 sm:max-w-md">
        <label htmlFor="clientes-buscar" className={ETIQUETA}>Buscar por nombre o teléfono</label>
        <input id="clientes-buscar" type="search" value={texto} onChange={(e) => setTexto(e.target.value)} autoComplete="off" className={CAMPO} />
        <p className="text-sm text-texto-2">El teléfono sirve para quienes reservaron sin cuenta.</p>
      </div>

      {consulta.cargando ? <EsqueletoFilas /> : null}
      {!consulta.cargando && consulta.error ? (
        <EstadoError mensaje={consulta.error} onReintentar={() => setVersion((v) => v + 1)} />
      ) : null}
      {!consulta.cargando && !consulta.error && todos.length === 0 ? (
        <EstadoVacio icono="equipo" titulo="Todavía no hay clientes" texto="Aparecen cuando alguien reserva en tu local." />
      ) : null}
      {!consulta.cargando && !consulta.error && todos.length > 0 && lista.length === 0 ? (
        <EstadoVacio icono="buscar" titulo="Ninguno coincide" texto="Probá con otro nombre o teléfono." />
      ) : null}

      {!consulta.cargando && !consulta.error && lista.length > 0 ? (
        <>
          <p aria-live="polite" className="text-sm text-texto-2">{lista.length} {lista.length === 1 ? 'cliente' : 'clientes'}</p>
          <ul className="flex flex-col divide-y divide-linea border-y border-linea">
            {lista.map((c) => {
              const cuenta = ES_CUENTA.test(c.clave);
              return (
                <li key={c.clave} className="flex flex-col gap-3 py-4">
                  <div className="flex flex-col gap-1">
                    <span className="text-base font-semibold text-texto">{c.nombre ?? 'Sin nombre cargado'}</span>
                    <span className="text-sm text-texto-2">{cuenta ? 'Con cuenta en Tuki' : `Sin cuenta · Tel. ${c.clave}`}</span>
                  </div>
                  <dl className="grid grid-cols-3 gap-3 text-sm">
                    <div className="flex flex-col gap-1">
                      <dt className="text-texto-2">Reservas</dt>
                      <dd className="text-base font-semibold text-texto tabular-nums">{c.reservas}</dd>
                    </div>
                    <div className="flex flex-col gap-1">
                      <dt className="text-texto-2">Faltazos</dt>
                      <dd className="text-base font-semibold text-texto tabular-nums">{c.faltazos}</dd>
                    </div>
                    <div className="flex flex-col gap-1">
                      <dt className="text-texto-2">Última visita</dt>
                      <dd className="text-base text-texto">{c.ultimaReserva ? fecha(c.ultimaReserva) : 'Sin datos'}</dd>
                    </div>
                  </dl>
                  {c.alerta ? <p className="text-sm font-semibold text-alerta">Muchos faltazos: confirmá antes de darle turno.</p> : null}
                  {c.bloqueado ? <p className="text-sm font-semibold text-error">Bloqueado: no puede reservar online en este local.</p> : null}
                  <button
                    type="button"
                    aria-expanded={abierto === c.clave}
                    onClick={() => setAbierto((v) => (v === c.clave ? null : c.clave))}
                    className={`${BOTON_SECUNDARIO} w-fit`}
                  >
                    {abierto === c.clave ? 'Ocultar ficha' : 'Ver ficha y notas'}
                  </button>
                  {abierto === c.clave ? (
                    <FichaCliente
                      key={`${c.clave}-${c.nota}-${c.bloqueado}`}
                      ficha={ficha}
                      cliente={c}
                      cuenta={cuenta}
                      onGuardado={(texto) => {
                        avisar(texto);
                        setVersion((v) => v + 1);
                      }}
                    />
                  ) : null}
                </li>
              );
            })}
          </ul>
        </>
      ) : null}
    </div>
  );
}

/** Ficha del cliente: DNI/NIE, teléfono, nota interna del local y bloqueo para reservas online. */
function FichaCliente({
  ficha,
  cliente,
  cuenta,
  onGuardado,
}: {
  ficha: FichaLocal;
  cliente: ClientePanel;
  cuenta: boolean;
  onGuardado: (texto: string) => void;
}) {
  const ayuda = useId();
  const [nota, setNota] = useState(cliente.nota);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const enviar = async (datos: { nota: string; bloqueado: boolean }, texto: string) => {
    if (enviando) return;
    setError(null);
    setEnviando(true);
    try {
      await guardarClienteLocal(ficha, { clave: cliente.clave, ...datos });
      onGuardado(texto);
    } catch (err) {
      setError(err instanceof ErrorPanel ? err.message : 'No pudimos guardar. Probá de nuevo.');
    } finally {
      setEnviando(false);
    }
  };

  const guardarNota = (e: FormEvent) => {
    e.preventDefault();
    if (nota.trim().length > 500) return setError('La nota es demasiado larga. Acortala (máximo 500 caracteres).');
    void enviar({ nota: nota.trim(), bloqueado: cliente.bloqueado }, 'Nota guardada');
  };

  const alternarBloqueo = () => {
    const bloqueado = !cliente.bloqueado;
    void enviar(
      { nota: cliente.nota, bloqueado },
      bloqueado ? 'Cliente bloqueado para reservas online' : 'Cliente desbloqueado para reservas online',
    );
  };

  return (
    <div className="flex flex-col gap-5 rounded-2xl bg-superficie-hundida p-4">
      <dl className="grid gap-3 text-sm sm:grid-cols-2">
        <div className="flex flex-col gap-1">
          <dt className="text-texto-2">DNI o NIE</dt>
          <dd className="text-base text-texto tabular-nums">{cliente.dni ?? 'Sin DNI cargado'}</dd>
        </div>
        <div className="flex flex-col gap-1">
          <dt className="text-texto-2">Teléfono</dt>
          <dd className="text-base text-texto tabular-nums">{cliente.telefono ?? (cuenta ? 'Sin teléfono cargado' : cliente.clave)}</dd>
        </div>
      </dl>

      <form onSubmit={guardarNota} className="flex flex-col gap-3">
        <div className="flex flex-col gap-2">
          <label htmlFor={`${ayuda}-nota`} className={ETIQUETA}>Nota interna del club</label>
          <textarea
            id={`${ayuda}-nota`}
            rows={3}
            maxLength={500}
            value={nota}
            onChange={(e) => setNota(e.target.value)}
            aria-describedby={`${ayuda}-nota-ayuda`}
            className="w-full rounded-xl border border-control-borde bg-superficie px-3 py-2 text-base text-texto"
          />
          <p id={`${ayuda}-nota-ayuda`} className="text-sm text-texto-2 tabular-nums">Solo la ve el equipo del local. {nota.length}/500</p>
        </div>
        <div>
          <button type="submit" disabled={enviando} className={BOTON_SECUNDARIO}>{enviando ? 'Guardando…' : 'Guardar nota'}</button>
        </div>
      </form>

      <div className="flex flex-col gap-3 border-t border-linea pt-4">
        <p className="text-base text-texto">
          {cliente.bloqueado
            ? 'Este cliente está bloqueado: no puede reservar online en tu local. Desbloquealo para habilitarlo de nuevo.'
            : 'Este cliente puede reservar online en tu local. Bloquealo si no querés que reserve online.'}
        </p>
        <div>
          <button type="button" disabled={enviando} onClick={alternarBloqueo} className={BOTON_SECUNDARIO}>
            {cliente.bloqueado ? 'Desbloquear cliente' : 'Bloquear cliente'}
          </button>
        </div>
      </div>

      {error ? <p role="alert" className="text-sm text-error">{error}</p> : null}
    </div>
  );
}
