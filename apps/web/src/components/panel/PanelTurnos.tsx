'use client';

import { useCallback, useState } from 'react';
import { CabeceraVista } from './CabeceraVista';
import { FormularioTurno } from './FormularioTurno';
import { Hoja } from './Hoja';
import { Segmentado } from './Controles';
import { CANCHAS, DEPORTE_POR_CANCHA, ETIQUETA_ESTADO, HORAS, type EstadoTurno, type Turno } from './datos';
import { useConsulta } from './useConsulta';
import { useDiferido } from './useDiferido';
import { usePanel } from './PanelProvider';
import { buscarTurnos } from '@/lib/api/panel';
import type { FiltroEstado } from '@/types/panel';
import { Icono } from '@/components/Icon';
import { EsqueletoFilas } from '@/components/ui/Esqueleto';
import { EstadoError } from '@/components/ui/EstadoError';
import { EstadoVacio } from '@/components/ui/EstadoVacio';

type Vista = 'lista' | 'grilla';
type Edicion = { turno?: Turno; inicial?: { cancha: string; hora: string } } | null;

const ESTADO_CLASE: Record<EstadoTurno, string> = {
  pendiente: 'bg-alerta-suave text-alerta',
  confirmado: 'bg-ok-suave text-ok',
  cancelado: 'bg-error-suave text-error',
};

const FILTROS: { valor: FiltroEstado; texto: string }[] = [
  { valor: 'todos', texto: 'Todos' },
  { valor: 'activos', texto: 'Activos' },
  { valor: 'pendientes', texto: 'Pendientes' },
];

const VISTAS: { valor: Vista; texto: string }[] = [
  { valor: 'lista', texto: 'Lista' },
  { valor: 'grilla', texto: 'Grilla' },
];

export function PanelTurnos() {
  const { carga, reintentar, versionTurnos } = usePanel();
  const [texto, setTexto] = useState('');
  const [filtro, setFiltro] = useState<FiltroEstado>('todos');
  const [vista, setVista] = useState<Vista>('lista');
  const [edicion, setEdicion] = useState<Edicion>(null);
  const cerrar = useCallback(() => setEdicion(null), []);
  const textoDiferido = useDiferido(texto, 250);

  // Cada cambio de búsqueda, filtro o escritura de turnos vuelve a consultar la capa de servicios.
  const clave = JSON.stringify([textoDiferido, filtro, versionTurnos]);
  const consulta = useConsulta(() => buscarTurnos({ texto: textoDiferido, estado: filtro }), clave);
  const visibles = consulta.datos ?? [];
  const hayFiltros = texto.trim() !== '' || filtro !== 'todos';

  const limpiar = () => {
    setTexto('');
    setFiltro('todos');
  };

  const cabecera = (
    <CabeceraVista
      titulo="Turnos"
      contexto="Datos de ejemplo. Los cambios viven en esta sesión."
      acciones={
        <>
          <Segmentado etiqueta="Vista" opciones={VISTAS} valor={vista} onCambio={setVista} />
          <button type="button" onClick={() => setEdicion({})} disabled={carga !== 'listo'} className="inline-flex min-h-12 items-center gap-2 rounded-full bg-marca px-5 text-base font-semibold text-sobre-marca transition-[transform,background-color] duration-300 hover:bg-marca/90 active:scale-[0.98] disabled:opacity-60">
            <Icono nombre="mas" className="size-5" />
            Nuevo turno
          </button>
        </>
      }
    />
  );

  if (carga === 'error') {
    return (
      <div className="flex flex-col gap-6">
        {cabecera}
        <EstadoError mensaje="No pudimos traer los turnos." onReintentar={reintentar} />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {cabecera}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Icono nombre="buscar" className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-texto-2" />
          <input
            type="search"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            placeholder="Buscar cliente o cancha"
            aria-label="Buscar por cliente o cancha"
            className="h-11 w-full rounded-xl border border-control-borde bg-superficie pr-3 pl-10 text-base text-texto placeholder:text-texto-2"
          />
        </div>
        <Segmentado etiqueta="Filtrar por estado" opciones={FILTROS} valor={filtro} onCambio={setFiltro} />
      </div>

      {consulta.cargando ? (
        <EsqueletoFilas filas={5} />
      ) : consulta.error ? (
        <EstadoError mensaje={consulta.error} onReintentar={reintentar} />
      ) : (
        <>
          <p aria-live="polite" className="text-sm text-texto-2">
            {visibles.length} {visibles.length === 1 ? 'turno' : 'turnos'}
          </p>

          {visibles.length === 0 ? (
            hayFiltros ? (
              <EstadoVacio icono="buscar" titulo="No hay turnos que coincidan." texto="Probá con otro nombre o quitá los filtros." accion={{ texto: 'Limpiar búsqueda y filtros', onClick: limpiar }} />
            ) : (
              <EstadoVacio icono="agenda" titulo="Todavía no hay turnos." texto="Creá el primero y aparece acá al instante." accion={{ texto: 'Crear el primer turno', onClick: () => setEdicion({}) }} />
            )
          ) : vista === 'lista' ? (
            <ul className="divide-y divide-linea overflow-hidden rounded-2xl border border-linea bg-superficie">
              {visibles.map((t) => (
                <li key={t.id}>
                  <button
                    type="button"
                    onClick={() => setEdicion({ turno: t })}
                    className="flex min-h-14 w-full items-center gap-4 px-4 py-3.5 text-left transition-colors duration-300 hover:bg-superficie-hundida"
                  >
                    <span className="w-12 shrink-0 text-base font-semibold tabular-nums text-texto">{t.hora}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-base text-texto">{t.cliente}</span>
                      <span className="block text-sm text-texto-2">{t.cancha} · {DEPORTE_POR_CANCHA[t.cancha]}</span>
                    </span>
                    <span className={`shrink-0 rounded-full px-3 py-1 text-sm font-medium ${ESTADO_CLASE[t.estado]}`}>{ETIQUETA_ESTADO[t.estado]}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-linea bg-superficie">
              <table className="w-full min-w-[32rem] border-collapse text-left">
                <caption className="sr-only">Turnos por hora y cancha</caption>
                <thead>
                  <tr className="border-b border-linea">
                    <th scope="col" className="w-20 px-4 py-3 text-sm font-medium text-texto-2">Hora</th>
                    {CANCHAS.map((c) => (
                      <th key={c} scope="col" className="px-4 py-3 text-sm font-medium text-texto-2">{c}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {HORAS.map((h) => (
                    <tr key={h} className="border-b border-linea last:border-b-0">
                      <th scope="row" className="px-4 py-3 text-base font-semibold tabular-nums text-texto">{h}</th>
                      {CANCHAS.map((c) => {
                        const t = visibles.find((x) => x.hora === h && x.cancha === c && x.estado !== 'cancelado');
                        return (
                          <td key={c} className="p-2">
                            {t ? (
                              <button
                                type="button"
                                onClick={() => setEdicion({ turno: t })}
                                aria-label={`${h}, ${c}: ${t.cliente}, ${ETIQUETA_ESTADO[t.estado]}. Editar`}
                                className={`flex min-h-14 w-full flex-col items-start justify-center rounded-xl px-3 py-2 text-left transition-[transform,background-color] duration-300 active:scale-[0.98] ${
                                  t.estado === 'confirmado' ? 'bg-marca text-sobre-marca hover:bg-marca/90' : 'bg-alerta-suave text-alerta hover:brightness-95'
                                }`}
                              >
                                <span className="truncate text-sm font-semibold">{t.cliente}</span>
                                <span className="text-xs">{ETIQUETA_ESTADO[t.estado]}</span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setEdicion({ inicial: { cancha: c, hora: h } })}
                                aria-label={`${h}, ${c}: libre. Crear turno`}
                                className="flex min-h-14 w-full items-center justify-center rounded-xl border border-dashed border-control-borde px-3 text-sm text-texto-2 transition-colors duration-300 hover:border-marca hover:text-texto"
                              >
                                Libre
                              </button>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      <Hoja abierta={edicion !== null} onCerrar={cerrar} titulo={edicion?.turno ? 'Editar turno' : 'Nuevo turno'}>
        {edicion ? (
          <FormularioTurno key={edicion.turno?.id ?? `${edicion.inicial?.cancha}-${edicion.inicial?.hora}`} turno={edicion.turno} inicial={edicion.inicial} onGuardado={cerrar} onCancelar={cerrar} />
        ) : null}
      </Hoja>
    </div>
  );
}
