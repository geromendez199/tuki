'use client';

import { useCallback, useState, useSyncExternalStore } from 'react';
import { CabeceraVista } from './CabeceraVista';
import { FormularioTurno } from './FormularioTurno';
import { Hoja } from './Hoja';
import { CANCHAS, DEPORTE_POR_CANCHA, ETIQUETA_ESTADO, HORAS, formatearPesos, turnosActivos, type Turno } from './datos';
import { usePanel } from './PanelProvider';
import { EsqueletoFilas, EsqueletoMetricas } from '@/components/ui/Esqueleto';
import { EstadoError } from '@/components/ui/EstadoError';
import { EstadoVacio } from '@/components/ui/EstadoVacio';
import { Icono } from '@/components/Icon';

const ESTADO_CLASE = {
  pendiente: 'bg-alerta-suave text-alerta',
  confirmado: 'bg-ok-suave text-ok',
  cancelado: 'bg-error-suave text-error',
} as const;

const METRICA = 'flex flex-col gap-2 rounded-2xl border border-linea bg-superficie p-5';

// La fecha se formatea en el navegador (useSyncExternalStore evita desfasar el HTML del servidor).
const formatearFecha = (d: Date) => {
  const texto = d.toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' });
  return texto.charAt(0).toUpperCase() + texto.slice(1);
};

export function PanelHoy() {
  const { turnos, transacciones, carga, reintentar, cambiarEstado, avisar } = usePanel();
  const [nuevo, setNuevo] = useState(false);
  const cerrar = useCallback(() => setNuevo(false), []);
  const fecha = useSyncExternalStore(
    () => () => undefined,
    () => formatearFecha(new Date()),
    () => '',
  );

  const activos = turnosActivos(turnos);
  const pendientes = turnos.filter((t) => t.estado === 'pendiente');
  const cobrado = transacciones.reduce((suma, t) => suma + t.montoCentavos, 0);
  const ocupacion = Math.round((activos.length / (CANCHAS.length * HORAS.length)) * 100);
  const cronologia = [...activos].sort((a, b) => a.hora.localeCompare(b.hora) || a.cancha.localeCompare(b.cancha));

  const confirmar = async (t: Turno) => {
    try {
      await cambiarEstado(t.id, 'confirmado');
      avisar(`Turno de ${t.cliente} confirmado`);
    } catch {
      avisar('No pudimos confirmar el turno. Probá de nuevo.', 'error');
    }
  };

  const cabecera = (
    <CabeceraVista
      titulo="Hoy"
      contexto={<>{fecha ? `${fecha} · ` : ''}Datos de ejemplo</>}
      acciones={
        <button type="button" onClick={() => setNuevo(true)} disabled={carga !== 'listo'} className="inline-flex min-h-12 items-center gap-2 rounded-full bg-marca px-5 text-base font-semibold text-sobre-marca transition-[transform,background-color] duration-300 hover:bg-marca/90 active:scale-[0.98] disabled:opacity-60">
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
        <EstadoError mensaje="Revisá tu conexión y probá de nuevo." onReintentar={reintentar} />
      </div>
    );
  }

  if (carga === 'cargando') {
    return (
      <div className="flex flex-col gap-8">
        {cabecera}
        <EsqueletoMetricas />
        <EsqueletoFilas filas={4} />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      {cabecera}

      <section aria-label="Resumen" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className={METRICA}>
          <p className="text-sm text-texto-2">Turnos activos</p>
          <p className="text-3xl font-semibold tracking-tight tabular-nums text-texto">{activos.length}</p>
        </div>
        <div className={METRICA}>
          <p className="text-sm text-texto-2">Pendientes</p>
          <p className="text-3xl font-semibold tracking-tight tabular-nums text-texto">{pendientes.length}</p>
        </div>
        <div className={METRICA}>
          <p className="text-sm text-texto-2">Cobrado hoy</p>
          <p className="text-3xl font-semibold tracking-tight tabular-nums text-texto">{formatearPesos(cobrado)}</p>
        </div>
        <div className={METRICA}>
          <p className="text-sm text-texto-2">Ocupación de la franja</p>
          <p className="text-3xl font-semibold tracking-tight tabular-nums text-texto">{ocupacion}%</p>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <section aria-labelledby="proximas" className="flex flex-col gap-3 lg:col-span-2">
          <h2 id="proximas" className="text-lg font-semibold tracking-tight text-texto">Próximas acciones</h2>
          {pendientes.length === 0 ? (
            <EstadoVacio icono="ok" titulo="Todo confirmado" texto="No hay turnos pendientes de confirmar." />
          ) : (
            <ul className="divide-y divide-linea overflow-hidden rounded-2xl border border-linea bg-superficie">
              {pendientes.map((t) => (
                <li key={t.id} className="flex min-h-14 items-center justify-between gap-3 px-4 py-3.5">
                  <div className="min-w-0">
                    <p className="truncate text-base font-medium text-texto">{t.cliente}</p>
                    <p className="text-sm text-texto-2 tabular-nums">{t.hora} · {t.cancha}</p>
                  </div>
                  <button type="button" onClick={() => confirmar(t)} className="inline-flex min-h-11 shrink-0 items-center rounded-full bg-marca px-4 text-sm font-semibold text-sobre-marca transition-[transform,background-color] duration-300 hover:bg-marca/90 active:scale-[0.98]">
                    Confirmar
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="dia" className="flex flex-col gap-3 lg:col-span-3">
          <h2 id="dia" className="text-lg font-semibold tracking-tight text-texto">Turnos del día</h2>
          {cronologia.length === 0 ? (
            <EstadoVacio icono="agenda" titulo="Sin turnos hoy" texto="Cuando alguien reserve o cargues un turno, aparece acá." />
          ) : (
            <ul className="divide-y divide-linea overflow-hidden rounded-2xl border border-linea bg-superficie">
              {cronologia.map((t) => (
                <li key={t.id} className="flex min-h-14 items-center gap-4 px-4 py-3.5">
                  <span className="w-12 shrink-0 text-base font-semibold tabular-nums text-texto">{t.hora}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-base text-texto">{t.cliente}</p>
                    <p className="text-sm text-texto-2">{t.cancha} · {DEPORTE_POR_CANCHA[t.cancha]}</p>
                  </div>
                  <span className={`shrink-0 rounded-full px-3 py-1 text-sm font-medium ${ESTADO_CLASE[t.estado]}`}>{ETIQUETA_ESTADO[t.estado]}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <Hoja abierta={nuevo} onCerrar={cerrar} titulo="Nuevo turno">
        <FormularioTurno onGuardado={cerrar} onCancelar={cerrar} />
      </Hoja>
    </div>
  );
}
