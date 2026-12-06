'use client';

import { useCallback, useMemo, useState } from 'react';
import { CabeceraVista } from './CabeceraVista';
import { FormularioTurno } from './FormularioTurno';
import { Hoja } from './Hoja';
import { Segmentado } from './Controles';
import { CANCHAS, DEPORTE_POR_CANCHA, ETIQUETA_ESTADO, HORAS, type EstadoTurno, type Turno } from './datos';
import { usePanel } from './PanelProvider';
import { Icono } from '@/components/Icon';

type Filtro = 'todos' | 'activos' | 'pendientes';
type Vista = 'lista' | 'grilla';
type Edicion = { turno?: Turno; inicial?: { cancha: string; hora: string } } | null;

const ESTADO_CLASE: Record<EstadoTurno, string> = {
  pendiente: 'bg-alerta-suave text-alerta',
  confirmado: 'bg-ok-suave text-ok',
  cancelado: 'bg-error-suave text-error',
};

const FILTROS = [
  { valor: 'todos', texto: 'Todos' },
  { valor: 'activos', texto: 'Activos' },
  { valor: 'pendientes', texto: 'Pendientes' },
] as const;

const VISTAS = [
  { valor: 'lista', texto: 'Lista' },
  { valor: 'grilla', texto: 'Grilla' },
] as const;

export function PanelTurnos() {
  const { turnos } = usePanel();
  const [busqueda, setBusqueda] = useState('');
  const [filtro, setFiltro] = useState<Filtro>('todos');
  const [vista, setVista] = useState<Vista>('lista');
  const [edicion, setEdicion] = useState<Edicion>(null);
  const cerrar = useCallback(() => setEdicion(null), []);

  const visibles = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return turnos
      .filter((t) => {
        if (filtro === 'activos') return t.estado !== 'cancelado';
        if (filtro === 'pendientes') return t.estado === 'pendiente';
        return true;
      })
      .filter((t) => !q || t.cliente.toLowerCase().includes(q) || t.cancha.toLowerCase().includes(q))
      .sort((a, b) => a.hora.localeCompare(b.hora) || a.cancha.localeCompare(b.cancha));
  }, [turnos, busqueda, filtro]);

  const limpiar = () => {
    setBusqueda('');
    setFiltro('todos');
  };

  return (
    <div className="flex flex-col gap-6">
      <CabeceraVista
        titulo="Turnos"
        contexto="Datos de ejemplo. Los cambios viven en esta sesión."
        acciones={
          <>
            <Segmentado etiqueta="Vista" opciones={[...VISTAS]} valor={vista} onCambio={setVista} />
            <button type="button" onClick={() => setEdicion({})} className="inline-flex min-h-12 items-center gap-2 rounded-full bg-marca px-5 text-base font-semibold text-sobre-marca transition-[transform,background-color] duration-300 hover:bg-marca/90 active:scale-[0.98]">
              <Icono nombre="mas" className="size-5" />
              Nuevo turno
            </button>
          </>
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Icono nombre="buscar" className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-texto-2" />
          <input
            type="search"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar cliente o cancha"
            aria-label="Buscar por cliente o cancha"
            className="h-11 w-full rounded-xl border border-control-borde bg-superficie pr-3 pl-10 text-base text-texto placeholder:text-texto-2"
          />
        </div>
        <Segmentado etiqueta="Filtrar por estado" opciones={[...FILTROS]} valor={filtro} onCambio={setFiltro} />
      </div>

      <p aria-live="polite" className="text-sm text-texto-2">
        {visibles.length} {visibles.length === 1 ? 'turno' : 'turnos'}
      </p>

      {visibles.length === 0 ? (
        <div className="flex flex-col items-start gap-3 rounded-2xl border border-dashed border-control-borde p-6">
          <p className="text-base font-semibold text-texto">No hay turnos que coincidan.</p>
          <button type="button" onClick={limpiar} className="inline-flex min-h-11 items-center rounded-full px-4 text-base font-semibold text-marca transition-colors duration-300 hover:bg-marca-suave">
            Limpiar búsqueda y filtros
          </button>
        </div>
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

      <Hoja abierta={edicion !== null} onCerrar={cerrar} titulo={edicion?.turno ? 'Editar turno' : 'Nuevo turno'}>
        {edicion ? (
          <FormularioTurno key={edicion.turno?.id ?? `${edicion.inicial?.cancha}-${edicion.inicial?.hora}`} turno={edicion.turno} inicial={edicion.inicial} onGuardado={cerrar} onCancelar={cerrar} />
        ) : null}
      </Hoja>
    </div>
  );
}
