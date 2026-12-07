'use client';

import { useCallback, useState } from 'react';
import { CabeceraVista } from './CabeceraVista';
import { DetalleTurno } from './DetalleTurno';
import { FormularioTurno } from './FormularioTurno';
import { Hoja } from './Hoja';
import { BOTON_PRIMARIO, ESTADO_CLASE, ETIQUETA_ESTADO, METRICA, fechaLarga, turnosActivos } from './datos';
import { usePanel } from './PanelProvider';
import { importe } from '@/lib/publico';
import type { Turno } from '@/types/panel';
import { EsqueletoFilas, EsqueletoMetricas } from '@/components/ui/Esqueleto';
import { EstadoError } from '@/components/ui/EstadoError';
import { EstadoVacio } from '@/components/ui/EstadoVacio';
import { Icono } from '@/components/Icon';

type Abierto = { nuevo: true } | { turno: Turno } | null;

export function PanelHoy() {
  const { ficha, hoy, turnos, movimientos, carga, reintentar, refrescarTurnos } = usePanel();
  const [abierto, setAbierto] = useState<Abierto>(null);
  const cerrar = useCallback(() => setAbierto(null), []);

  const cabecera = (
    <CabeceraVista
      titulo="Hoy"
      contexto={hoy ? fechaLarga(hoy) : undefined}
      acciones={
        <button type="button" onClick={() => setAbierto({ nuevo: true })} disabled={carga !== 'listo'} className={BOTON_PRIMARIO}>
          <Icono nombre="mas" className="size-5" />
          Nuevo turno
        </button>
      }
    />
  );

  if (carga === 'error') {
    return (
      <div className="flex flex-col gap-8">
        {cabecera}
        <EstadoError mensaje="No pudimos traer los datos del local. Revisá tu conexión y probá de nuevo." onReintentar={reintentar} />
      </div>
    );
  }

  if (carga !== 'listo' || !ficha) {
    return (
      <div className="flex flex-col gap-8">
        {cabecera}
        <EsqueletoMetricas />
        <EsqueletoFilas filas={4} />
      </div>
    );
  }

  const activos = turnosActivos(turnos);
  const pendientes = turnos.filter((t) => t.estado === 'pendiente');
  const enCaja = movimientos.reduce((suma, m) => suma + m.montoCentavos, 0);
  const senas = turnos.reduce((suma, t) => suma + (t.senaCobrada ? t.senaCentavos : 0), 0);

  return (
    <div className="flex flex-col gap-8">
      {cabecera}

      <section aria-label="Resumen" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className={METRICA}>
          <p className="text-sm text-texto-2">Turnos de hoy</p>
          <p className="text-3xl font-semibold tracking-tight tabular-nums text-texto">{activos.length}</p>
        </div>
        <div className={METRICA}>
          <p className="text-sm text-texto-2">Esperando seña</p>
          <p className="text-3xl font-semibold tracking-tight tabular-nums text-texto">{pendientes.length}</p>
        </div>
        <div className={METRICA}>
          <p className="text-sm text-texto-2">Registrado en caja hoy</p>
          <p className="text-3xl font-semibold tracking-tight tabular-nums text-texto">{importe(enCaja, ficha.moneda)}</p>
        </div>
        <div className={METRICA}>
          <p className="text-sm text-texto-2">Señas cobradas de estos turnos</p>
          <p className="text-3xl font-semibold tracking-tight tabular-nums text-texto">{importe(senas, ficha.moneda)}</p>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <section aria-labelledby="proximas" className="flex flex-col gap-3 lg:col-span-2">
          <h2 id="proximas" className="text-lg font-semibold tracking-tight text-texto">Esperan seña</h2>
          {pendientes.length === 0 ? (
            <EstadoVacio icono="ok" titulo="Nada pendiente" texto="No hay turnos esperando seña." />
          ) : (
            <ul className="divide-y divide-linea overflow-hidden rounded-2xl border border-linea bg-superficie">
              {pendientes.map((t) => (
                <li key={t.id} className="flex min-h-14 items-center justify-between gap-3 px-4 py-3.5">
                  <div className="min-w-0">
                    <p className="truncate text-base font-medium text-texto">{t.cliente}</p>
                    <p className="text-sm text-texto-2 tabular-nums">{t.hora} · {t.cancha}</p>
                  </div>
                  <button type="button" onClick={() => setAbierto({ turno: t })} className="inline-flex min-h-11 shrink-0 items-center rounded-full bg-marca px-4 text-sm font-semibold text-sobre-marca transition-[transform,background-color] duration-300 hover:bg-marca/90 active:scale-[0.98]">
                    Resolver
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="dia" className="flex flex-col gap-3 lg:col-span-3">
          <h2 id="dia" className="text-lg font-semibold tracking-tight text-texto">Turnos del día</h2>
          {activos.length === 0 ? (
            <EstadoVacio icono="agenda" titulo="Sin turnos hoy" texto="Cuando alguien reserve o cargues un turno, aparece acá." accion={{ texto: 'Cargar un turno', onClick: () => setAbierto({ nuevo: true }) }} />
          ) : (
            <ul className="divide-y divide-linea overflow-hidden rounded-2xl border border-linea bg-superficie">
              {activos.map((t) => (
                <li key={t.id}>
                  <button type="button" onClick={() => setAbierto({ turno: t })} className="flex min-h-14 w-full items-center gap-4 px-4 py-3.5 text-left transition-colors duration-300 hover:bg-superficie-hundida">
                    <span className="w-12 shrink-0 text-base font-semibold tabular-nums text-texto">{t.hora}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-base text-texto">{t.cliente}</span>
                      <span className="block text-sm text-texto-2">{t.cancha}</span>
                    </span>
                    <span className={`shrink-0 rounded-full px-3 py-1 text-sm font-medium ${ESTADO_CLASE[t.estado]}`}>{ETIQUETA_ESTADO[t.estado]}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <Hoja abierta={abierto !== null} onCerrar={cerrar} titulo={abierto && 'turno' in abierto ? 'Turno' : 'Nuevo turno'}>
        {abierto && 'turno' in abierto ? (
          <DetalleTurno key={abierto.turno.id} ficha={ficha} turno={abierto.turno} onCerrar={cerrar} onCambio={refrescarTurnos} />
        ) : abierto ? (
          <FormularioTurno ficha={ficha} fecha={hoy} onGuardado={cerrar} onCancelar={cerrar} />
        ) : null}
      </Hoja>
    </div>
  );
}
