'use client';

import { useCallback, useMemo, useState } from 'react';
import { CabeceraVista } from './CabeceraVista';
import { Segmentado } from './Controles';
import { FormularioCobro } from './FormularioCobro';
import { Hoja } from './Hoja';
import { BOTON_PRIMARIO, BOTON_SECUNDARIO, MEDIOS, MEDIO_ETIQUETA, METRICA, SIN_DATO, etiquetaMedio, fechaLarga } from './datos';
import { usePanel } from './PanelProvider';
import { importe } from '@/lib/publico';
import { aCsv, descargarCsv, importeCsv } from '@/lib/csv';
import type { MedioCobro } from '@/types/panel';
import { Icono } from '@/components/Icon';
import { EsqueletoFilas, EsqueletoMetricas } from '@/components/ui/Esqueleto';
import { EstadoError } from '@/components/ui/EstadoError';
import { EstadoVacio } from '@/components/ui/EstadoVacio';

type Filtro = 'todos' | 'sin_dato' | MedioCobro;

const FILTROS: { valor: Filtro; texto: string }[] = [{ valor: 'todos', texto: 'Todos' }, ...MEDIOS.map((m) => ({ valor: m, texto: MEDIO_ETIQUETA[m] }))];

export function PanelCaja() {
  const { ficha, hoy, movimientos, carga, reintentar } = usePanel();
  const [filtro, setFiltro] = useState<Filtro>('todos');
  const [nuevo, setNuevo] = useState(false);
  const cerrar = useCallback(() => setNuevo(false), []);

  const total = useMemo(() => movimientos.reduce((s, m) => s + m.montoCentavos, 0), [movimientos]);
  const porMedio = useMemo(() => {
    const acumulado: Record<MedioCobro, number> = { efectivo: 0, transferencia: 0, tarjeta: 0 };
    let sinDato = 0;
    for (const m of movimientos) {
      if (m.medio) acumulado[m.medio] += m.montoCentavos;
      else sinDato += m.montoCentavos;
    }
    return { ...acumulado, sinDato };
  }, [movimientos]);
  const haySinDato = movimientos.some((m) => m.medio === null);
  const filtros = haySinDato ? [...FILTROS, { valor: 'sin_dato' as Filtro, texto: SIN_DATO }] : FILTROS;
  const visibles = movimientos.filter((m) => filtro === 'todos' || (filtro === 'sin_dato' ? m.medio === null : m.medio === filtro));

  // Exporta el día que se ve (la caja sólo muestra hoy). Incluye todos los movimientos y el resumen por medio.
  const exportar = () => {
    if (!hoy) return;
    const etiquetaTipo: Record<string, string> = { sena: 'Seña', cobro_saldo: 'Cobro de saldo', venta_extra: 'Venta' };
    const filas: (string | number | null)[][] = [
      ['Fecha', 'Hora', 'Tipo', 'Concepto', 'Cliente', 'Medio de pago', 'Importe'],
      ...movimientos.map((m) => [hoy, m.hora, etiquetaTipo[m.tipo] ?? m.tipo, m.turnoCancelado ? `${m.concepto} (turno cancelado)` : m.concepto, m.cliente, etiquetaMedio(m.medio), importeCsv(m.montoCentavos)]),
      [],
      ['Resumen por medio de pago', 'Importe'],
      ...MEDIOS.map((m) => [MEDIO_ETIQUETA[m], importeCsv(porMedio[m])]),
      ...(haySinDato ? [[SIN_DATO, importeCsv(porMedio.sinDato)]] : []),
      ['Total', importeCsv(total)],
    ];
    descargarCsv(`caja-${hoy}.csv`, aCsv(filas));
  };

  const cabecera = (
    <CabeceraVista
      titulo="Caja"
      contexto={hoy ? `${fechaLarga(hoy)} · señas, saldos y ventas` : undefined}
      acciones={
        <>
        <button type="button" onClick={exportar} disabled={carga !== 'listo' || movimientos.length === 0} className={BOTON_SECUNDARIO}>
          <Icono nombre="compartir" className="size-5" />
          Exportar CSV
        </button>
        <button type="button" onClick={() => setNuevo(true)} disabled={carga !== 'listo'} className={BOTON_PRIMARIO}>
          <Icono nombre="mas" className="size-5" />
          Registrar cobro
        </button>
        </>
      }
    />
  );

  if (carga === 'error') {
    return (
      <div className="flex flex-col gap-8">
        {cabecera}
        <EstadoError mensaje="No pudimos traer los cobros." onReintentar={reintentar} />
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

  return (
    <div className="flex flex-col gap-8">
      {cabecera}

      <section aria-label="Resumen de caja" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className={`${METRICA} sm:col-span-2 lg:col-span-1`}>
          <p className="text-sm text-texto-2">Total del día</p>
          <p className="text-3xl font-semibold tracking-tight tabular-nums text-texto">{importe(total, ficha.moneda)}</p>
        </div>
        {MEDIOS.map((m) => (
          <div key={m} className={METRICA}>
            <p className="text-sm text-texto-2">{MEDIO_ETIQUETA[m]}</p>
            <p className="text-2xl font-semibold tracking-tight tabular-nums text-texto">{importe(porMedio[m], ficha.moneda)}</p>
          </div>
        ))}
        {haySinDato ? (
          <div className={METRICA}>
            <p className="text-sm text-texto-2">{SIN_DATO}</p>
            <p className="text-2xl font-semibold tracking-tight tabular-nums text-texto">{importe(porMedio.sinDato, ficha.moneda)}</p>
          </div>
        ) : null}
      </section>
      <p className="-mt-4 text-sm text-texto-2">La caja suma señas, cobros de saldo y ventas. Los totales de días anteriores ahora incluyen las señas cobradas ese día, también las de turnos que después se cancelaron.</p>

      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold tracking-tight text-texto">Movimientos</h2>
          <Segmentado etiqueta="Filtrar por medio" opciones={filtros} valor={filtro} onCambio={setFiltro} />
        </div>
        <p aria-live="polite" className="text-sm text-texto-2">
          {visibles.length} {visibles.length === 1 ? 'movimiento' : 'movimientos'}
        </p>

        {visibles.length === 0 ? (
          movimientos.length === 0 ? (
            <EstadoVacio icono="caja" titulo="Todavía no hay cobros hoy." texto="Registrá el saldo de un turno o una venta." accion={{ texto: 'Registrar el primer cobro', onClick: () => setNuevo(true) }} />
          ) : (
            <EstadoVacio icono="caja" titulo="No hay cobros con ese medio." accion={{ texto: 'Ver todos los medios', onClick: () => setFiltro('todos') }} />
          )
        ) : (
          <ul className="divide-y divide-linea overflow-hidden rounded-2xl border border-linea bg-superficie">
            {visibles.map((m) => (
              <li key={m.id} className="flex min-h-14 items-center gap-4 px-4 py-3.5">
                <span className="w-12 shrink-0 text-base font-semibold tabular-nums text-texto">{m.hora}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-base text-texto">{m.cliente ?? m.concepto}</p>
                  <p className="text-sm text-texto-2">{m.cliente ? `${m.concepto} · ` : ''}{etiquetaMedio(m.medio)}{m.turnoCancelado ? ' · turno cancelado' : ''}</p>
                </div>
                <span className="shrink-0 text-base font-semibold tabular-nums text-texto">{importe(m.montoCentavos, ficha.moneda)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <Hoja abierta={nuevo} onCerrar={cerrar} titulo="Registrar cobro">
        {nuevo ? <FormularioCobro onGuardado={cerrar} onCancelar={cerrar} /> : null}
      </Hoja>
    </div>
  );
}
