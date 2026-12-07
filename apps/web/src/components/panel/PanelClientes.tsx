'use client';

import { useState } from 'react';
import { CAMPO, ETIQUETA } from './datos';
import { CabeceraVista } from './CabeceraVista';
import { usePanel } from './PanelProvider';
import { useConsulta } from './useConsulta';
import { listarClientes, type ClientePanel } from '@/lib/api/panel';
import { EsqueletoFilas } from '@/components/ui/Esqueleto';
import { EstadoError } from '@/components/ui/EstadoError';
import { EstadoVacio } from '@/components/ui/EstadoVacio';

const ES_CUENTA = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Clientes del local: reservas, faltazos y última visita. Lectura desde crm_clientes_local (sólo equipo del local). */
export function PanelClientes() {
  const { ficha, carga, reintentar } = usePanel();
  const [texto, setTexto] = useState('');
  const [version, setVersion] = useState(0);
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
                </li>
              );
            })}
          </ul>
        </>
      ) : null}
    </div>
  );
}
